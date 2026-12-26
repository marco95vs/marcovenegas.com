// The renter invests the down payment and closing cash. Each month the
// cheaper path invests the difference so both households use the same budget.
function housing(a) {
  const months = a.term * 12,
    down = (a.price * a.down) / 100,
    principal = a.price - down;
  const rate = a.rate / 1200,
    pi =
      principal === 0
        ? 0
        : rate === 0
          ? principal / months
          : (principal * rate) / -Math.expm1(-months * Math.log1p(rate));
  const start = down + (a.price * a.closing) / 100;
  const initialTax = (a.price * a.tax) / 1200,
    maintenance = (a.price * a.upkeep) / 1200;
  const pmi = (principal * a.pmi) / 1200;
  let balance = principal,
    buyFund = 0,
    rentFund = start,
    first,
    totalInterest = 0,
    rentWeight = 0,
    years = [];
  const growth = Math.pow(1 + a.roi / 100, 1 / 12);
  for (let n = 1; n <= a.years * 12; n++) {
    const y = Math.floor((n - 1) / 12);
    const carry = (1 + a.inflation / 100) ** y;
    const interest = balance * rate;
    totalInterest += interest;
    const mortgage = n > months ? 0 : n === months ? balance + interest : pi;
    const insurancePMI = balance > a.price * 0.8 + 0.0001 ? pmi : 0;
    const costs = [
      mortgage,
      initialTax * carry,
      a.hoa * carry,
      a.insurance * carry,
      maintenance * carry,
      insurancePMI,
      (a.extra + a.utility) * carry,
    ];
    const own = costs.reduce((s, v) => s + v, 0),
      rent = a.rent * (1 + a.rentGrowth / 100) ** y + a.renter * carry;
    if (n === 1)
      first = { own, rent, costs, interest, paid: mortgage - interest };
    balance = n >= months ? 0 : Math.max(0, balance + interest - mortgage);
    // Every additional dollar of starting gross rent shifts the difference by
    // the same amount whether the renter invests less or the buyer invests more.
    rentWeight = rentWeight * growth + (1 + a.rentGrowth / 100) ** y;
    rentFund = rentFund * growth + Math.max(0, own - rent);
    buyFund = buyFund * growth + Math.max(0, rent - own);
    if (n % 12 === 0) {
      const value = a.price * (1 + a.gain / 100) ** (n / 12),
        sale = (value * a.sale) / 100;
      const equity = value - balance - sale,
        owner = equity + buyFund;
      years.push({
        year: n / 12,
        value,
        balance,
        sale,
        equity,
        buyFund,
        owner,
        rentFund,
        difference: owner - rentFund,
        breakEvenRent: a.rent - (owner - rentFund) / rentWeight,
        interest: totalInterest,
      });
    }
  }
  return { down, start, principal, pi, first, years, end: years.at(-1) };
}
// Match each measure independently. Prefix estimates weight each observed ZIP once.
// Do not infer association dues from nearby addresses.
housing.lookup = function (z, state, index, data) {
  const result = {
    tax: state === "CA" ? 1 : (data.taxRates2024[state] ?? ""),
    hoa: data.hoaDuesAndCount[z]?.[0] ?? 0,
  };
  for (const [i, k, values] of [
    [0, "rent", data.rentFY2027],
    [1, "price", data.sale.prices],
  ]) {
    let value = "",
      tier = "missing",
      count = 0;
    if (state && values[z] > 0) {
      value = values[z];
      tier = "ZIP";
      count = 1;
    } else if (state) {
      const prefix = z.slice(0, 3);
      const group = [];
      for (let n = 0; n < 100; n++) {
        const zip = prefix + String(n).padStart(2, "0");
        if (values[zip] > 0 && index.get(zip)?.slice(0, 2) === state)
          group.push(values[zip]);
      }
      if (group.length >= 3) {
        group.sort((a, b) => a - b);
        count = group.length;
        value =
          (group[Math.floor((count - 1) / 2)] + group[Math.floor(count / 2)]) /
          2;
        tier = "Prefix";
      } else if (data.stateReference[state]?.[i] > 0) {
        value = data.stateReference[state][i];
        tier = "State";
      }
    }
    result[k] = value;
    result[k + "Tier"] = tier;
    result[k + "Count"] = count;
  }
  return result;
};
housing.reference = function (k, z, defaults, data) {
  const tier = defaults[k + "Tier"];
  if (!defaults[k]) return "unavailable";
  if (tier === "State")
    return k === "rent" ? data.sources.stateRent : data.sources.statePrice;
  if (tier === "Prefix") return "https://marcovenegas.com/housing/data.json";
  return k === "rent"
    ? data.sources.rentByZip[z] || data.sources.rent.replace("{zip}", z)
    : data.sale.url.replace("{zip}", z);
};
// Shared by the browser download and the regression suite.
housing.csv = function ({ a, r, z, state, defaults, data }) {
  const rows = [
    ["ZIP", "US " + z],
    ["state", state],
    ["reference_date", data.checked],
    ["rent_reference", housing.reference("rent", z, defaults, data)],
    ["rent_geography", defaults.rentTier ?? "ZIP"],
    ["rent_zip_count", defaults.rentCount ?? 1],
    [
      defaults.rentTier === "State"
        ? "state_all_unit_gross_rent_ACS_2020_24"
        : "HUD_2br_gross_rent_FY2027",
      defaults.rent,
    ],
    ["price_reference", housing.reference("price", z, defaults, data)],
    ["price_geography", defaults.priceTier ?? "ZIP"],
    ["price_zip_count", defaults.priceCount ?? 1],
    [
      defaults.priceTier === "State"
        ? "state_owner_home_value_2024"
        : "all_home_types_sale_3mo_to_Nov2026",
      defaults.price,
    ],
    [
      "hoa_reference",
      data.hoaDuesAndCount[z] ? data.sources.hoa : "unavailable",
    ],
    ["hoa_median", data.hoaDuesAndCount[z]?.[0] ?? ""],
    ["tax_reference", state === "CA" ? data.sources.ca : data.sources.tax],
    ["base_or_state_tax_pct", defaults.tax],
    ["mortgage_reference", data.sources.mortgage],
    ["mortgage_snapshot_pct", data.mortgage.percent],
    ["mortgage_date", data.mortgage.date],
    ["costs", "Insurance utilities assessments and growth are scenario inputs"],
    ["units", "USD. Rates in percent. Cash flows monthly unless specified."],
    [
      "monthly_fields",
      "rent incl utilities / renter insurance / HOA / owner insurance / utility / extra",
    ],
    [
      "annual_percent_fields",
      "rate / tax / upkeep / pmi / roi / inflation / rentGrowth / gain",
    ],
    ["one_time_percent_fields", "down / closing / sale"],
    ["term_and_years", "years"],
    ["assumption", "value"],
    ...Object.entries(a),
    ["upfront_USD", r.start.toFixed(2)],
    ["first_principal", r.first.paid.toFixed(2)],
    ["first_interest", r.first.interest.toFixed(2)],
    ...r.first.costs.map((n, i) => [
      [
        "payment",
        "tax",
        "hoa",
        "home_insurance",
        "maintenance",
        "PMI",
        "utilities_plus_assessments",
      ][i] + "_month_1",
      n.toFixed(2),
    ]),
    ["first_month_own", r.first.own.toFixed(2)],
    ["first_month_rent", r.first.rent.toFixed(2)],
    [],
    [
      "year",
      "home_value",
      "loan_balance",
      "selling_cost",
      "net_sale",
      "buyer_investment",
      "owner_total",
      "renter_total",
      "buy_minus_rent",
      "cumulative_interest",
      "break_even_starting_gross_rent_floor_zero",
    ],
    ...r.years.map((p) => [
      p.year,
      ...[
        p.value,
        p.balance,
        p.sale,
        p.equity,
        p.buyFund,
        p.owner,
        p.rentFund,
        p.difference,
        p.interest,
        p.breakEvenRent > 0 ? p.breakEvenRent : 0,
      ].map((n) => n.toFixed(2)),
    ]),
  ];
  return rows
    .map((row) =>
      row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
    )
    .join("\r\n");
};
if (typeof module !== "undefined") module.exports = housing;
