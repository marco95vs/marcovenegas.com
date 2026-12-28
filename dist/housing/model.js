// The renter invests the down payment and closing cash. Each month the
// cheaper path invests the difference so both households use the same budget.
function housing(a, replay = null) {
  // Replay starts at the same calendar year even when the stay is shortened.
  if (
    replay &&
    (replay.length < a.years ||
      replay.slice(0, a.years).some((x) => !Number.isFinite(x) || x <= -100))
  )
    throw Error("Incomplete annual returns");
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
  const initialTax = (a.price * a.tax) / 1200;
  const pmi = (principal * a.pmi) / 1200;
  let balance = principal,
    buyFund = 0,
    rentFund = start,
    first,
    totalInterest = 0,
    rentWeight = 0,
    buyerDeposits = 0,
    renterDeposits = 0,
    upfrontFund = start,
    buyerMonths = 0,
    renterMonths = 0,
    growth = 1,
    years = [];

  for (let n = 1; n <= a.years * 12; n++) {
    const y = Math.floor((n - 1) / 12);
    if ((n - 1) % 12 === 0)
      growth = (1 + (replay ? replay[y] : a.roi) / 100) ** (1 / 12);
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
    if (own - rent > 1e-6) renterMonths++;
    if (rent - own > 1e-6) buyerMonths++;
    upfrontFund *= growth;
    renterDeposits += Math.max(0, own - rent);
    buyerDeposits += Math.max(0, rent - own);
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
        upfrontFund,
        renterDeposits,
        buyerDeposits,
        renterMonths,
        buyerMonths,
        fromMonthly: rentFund - upfrontFund,
        rentReturn: rentFund - start - renterDeposits,
        buyReturn: buyFund - buyerDeposits,
        annualReturn: replay ? replay[y] : a.roi,
        breakEvenRent: a.rent - (owner - rentFund) / rentWeight,
        interest: totalInterest,
      });
    }
  }
  return { down, start, principal, pi, first, years, end: years.at(-1) };
}
// Hold price, term, cash to close and rent fixed. Recompute amortization,
// PMI, the payoff at sale and both portfolios for every candidate rate.
// PMI can switch off a month later at a threshold, so return a boundary
// rather than promising exact equality at the cents displayed.
housing.mortgageLimit = function (a, replay = null) {
  if (a.down === 100) return { status: "cash" };
  const at = (rate) => housing({ ...a, rate }, replay);
  let low = 0,
    high = 50;
  const floor = at(low),
    ceiling = at(high);
  if (floor.end.difference < -1e-5)
    return { status: "below", payment: floor.pi };
  if (ceiling.end.difference > 1e-5)
    return { status: "above", payment: ceiling.pi };
  for (let i = 0; i < 45; i++) {
    const mid = (low + high) / 2;
    if (at(mid).end.difference >= 0) low = mid;
    else high = mid;
  }
  const b = at((low + high) / 2);
  return {
    status: "within",
    rate: (low + high) / 2,
    payment: b.pi,
    allIn: b.first.own,
  };
};
// Repeat a historical annualized total return as a constant hypothetical rate.
// Monthly cash flows use the same budget and the same rate on either side.
housing.indexCase = function (a, series) {
  const returns = series.slice(-a.years);
  if (
    returns.length !== a.years ||
    returns.some((v) => !Number.isFinite(v) || v <= -100)
  )
    throw Error("Incomplete market history");
  const rate =
    100 *
    Math.expm1(
      returns.reduce((sum, v) => sum + Math.log1p(v / 100), 0) / returns.length,
    );
  return { rate, end: housing({ ...a, roi: rate }).end };
};
// Match each measure independently. Prefix estimates weight each observed ZIP once.
// Do not infer association dues from nearby addresses.
// Join complete bedroom schedules to the matching five-digit postal codes.
// Preserve the original URL for any two-bedroom observations already supplied.
housing.extend = function (base, groups) {
  const sizes = {};
  for (const file of groups)
    for (const [url, rows] of Object.entries(file)) {
      for (const [amounts, keys] of rows)
        for (const z of keys.split(" ")) {
          if (
            sizes[z] ||
            (base.rentFY2027[z] && base.rentFY2027[z] !== amounts[2])
          )
            throw Error("Inconsistent HUD observations for " + z);
          sizes[z] = { values: amounts, source: url };
          if (!base.rentFY2027[z]) {
            base.rentFY2027[z] = amounts[2];
            base.sources.rentByZip[z] = url;
          }
        }
    }
  base.sizes = sizes;
  return base;
};
housing.load = async function () {
  const [base, ...groups] = await Promise.all(
    ["data", "rents0", "rents1"].map(async (file) => {
      const response = await fetch("/housing/" + file + ".json");
      if (!response.ok) throw Error("Missing rent data");
      return response.json();
    }),
  );
  return housing.extend(base, groups);
};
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
  if (tier === "Prefix")
    return "https://github.com/marco95vs/marcovenegas.com/tree/main/dist/housing";
  return k === "rent"
    ? data.sources.rentByZip[z] || data.sources.rent.replace("{zip}", z)
    : data.sale.url.replace("{zip}", z);
};
// Shared by the browser download and the regression suite.
housing.csv = function ({
  a,
  r,
  z,
  state,
  defaults,
  data,
  es = false,
  bedrooms = 2,
  replay = null,
}) {
  const sizes = data.sizes?.[z];
  const chosen =
    sizes &&
    Number.isInteger(bedrooms) &&
    bedrooms >= 0 &&
    bedrooms <= 4 &&
    sizes.values[bedrooms] === a.rent;
  const limit = housing.mortgageLimit(a, replay);
  const rows = [
    ["ZIP", "US " + z],
    ["state", state],
    ["reference_date", data.checked],
    [
      "rent_reference",
      chosen ? sizes.source : housing.reference("rent", z, defaults, data),
    ],
    [
      "rent_input",
      chosen ? "HUD_FY2027" : a.rent === defaults.rent ? "benchmark" : "manual",
    ],
    ["bedrooms_studio_is_zero", chosen ? bedrooms : ""],
    ["rent_geography", defaults.rentTier ?? "ZIP"],
    ["rent_zip_count", defaults.rentCount ?? 1],
    [
      defaults.rentTier === "State"
        ? "state_all_unit_gross_rent_ACS_2020_24"
        : chosen
          ? "selected_HUD_rent_FY2027"
          : "HUD_2br_gross_rent_FY2027",
      chosen ? a.rent : defaults.rent,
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
      "rate / tax / pmi / roi / inflation / rentGrowth / gain",
    ],
    ["one_time_percent_fields", "down / closing / sale"],
    ["term_and_years", "years"],
    ["assumption", "value"],
    ...Object.entries(a).filter(([k]) => !replay || k !== "roi"),
    ["return_mode", replay ? "SP500_1996_onward" : "fixed"],
    ...(replay
      ? [["index_source", "https://www.slickcharts.com/sp500/returns"]]
      : []),
    ["mortgage_limit_status", limit.status],
    [
      "mortgage_PI_threshold",
      limit.status === "within" ? limit.payment.toFixed(2) : "",
    ],
    [
      "mortgage_rate_threshold_pct",
      limit.status === "within" ? limit.rate.toFixed(5) : "",
    ],
    ["upfront_USD", r.start.toFixed(2)],
    ["first_principal", r.first.paid.toFixed(2)],
    ["first_interest", r.first.interest.toFixed(2)],
    ...r.first.costs.map((n, i) => [
      [
        "payment",
        "tax",
        "hoa",
        "home_insurance",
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
      "annual_portfolio_return_pct",
      "upfront_investment_now",
      "rent_monthly_deposits",
      "rent_monthly_deposits_now",
      "rent_investment_gain",
      "buyer_monthly_deposits",
      "buyer_investment_gain",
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
        p.annualReturn,
        p.upfrontFund,
        p.renterDeposits,
        p.fromMonthly,
        p.rentReturn,
        p.buyerDeposits,
        p.buyReturn,
        p.rentFund,
        p.difference,
        p.interest,
        p.breakEvenRent > 0 ? p.breakEvenRent : 0,
      ].map((n) => n.toFixed(2)),
    ]),
  ];
  if (es) {
    const labels = {
      annual_portfolio_return_pct: "rendimiento_anual_pct",
      upfront_investment_now: "valor_inversión_inicial",
      rent_monthly_deposits: "aportaciones_mensuales_inquilino",
      rent_monthly_deposits_now: "valor_aportaciones_inquilino",
      rent_investment_gain: "ganancia_inquilino",
      buyer_monthly_deposits: "aportaciones_mensuales_comprador",
      buyer_investment_gain: "ganancia_comprador",
      return_mode: "tipo_de_rendimiento",
      SP500_1996_onward: "SP500_desde_1996",
      index_source: "fuente_índice",
      fixed: "fijo",
      mortgage_limit_status: "estado_del_límite",
      mortgage_PI_threshold: "límite_capital_intereses",
      mortgage_rate_threshold_pct: "tasa_límite_pct",
      cash: "de_contado",
      above: "superior",
      below: "inferior",
      within: "dentro",
      state: "estado",
      reference_date: "fecha_de_revisión",
      rent_reference: "fuente_renta",
      rent_input: "tipo_de_renta",
      benchmark: "referencia",
      bedrooms_studio_is_zero: "recámaras_estudio_es_cero",
      selected_HUD_rent_FY2027: "renta_HUD_elegida_2027",
      rent_geography: "zona_renta",
      rent_zip_count: "número_zip_renta",
      price_reference: "fuente_precio",
      price_geography: "zona_precio",
      price_zip_count: "número_zip_precio",
      hoa_reference: "fuente_hoa",
      hoa_median: "mediana_hoa",
      tax_reference: "fuente_predial",
      base_or_state_tax_pct: "predial_base_o_estatal_pct",
      mortgage_reference: "fuente_hipoteca",
      mortgage_snapshot_pct: "tasa_de_referencia_pct",
      mortgage_date: "fecha_hipoteca",
      costs: "gastos",
      units: "unidades",
      assumption: "supuesto",
      value: "valor",
      year: "año",
      home_value: "valor_vivienda",
      loan_balance: "saldo_hipoteca",
      selling_cost: "gastos_venta",
      net_sale: "venta_neta",
      buyer_investment: "inversión_comprador",
      owner_total: "saldo_comprador",
      renter_total: "saldo_inquilino",
      buy_minus_rent: "comprar_menos_rentar",
      cumulative_interest: "intereses_acumulados",
      break_even_starting_gross_rent_floor_zero:
        "renta_inicial_equilibrio_mínimo_cero",
      rent: "renta",
      price: "precio",
      down: "enganche",
      years: "años",
      term: "plazo",
      rate: "tasa",
      tax: "predial",
      insurance: "seguro",
      utility: "servicios",
      extra: "cargos",
      renter: "seguro_inquilino",
      closing: "cierre",
      sale: "venta",
      gain: "plusvalía",
      rentGrowth: "crecimiento_renta",
      inflation: "inflación",
      roi: "rendimiento",
      upfront_USD: "pago_inicial_usd",
      first_principal: "capital_inicial_pagado",
      first_interest: "interés_mes_1",
      first_month_own: "primer_mes_compra",
      first_month_rent: "primer_mes_renta",
      ZIP: "ZIP",
      State: "Estado",
      Prefix: "Prefijo",
      unavailable: "sin_dato",
      payment_month_1: "hipoteca_mes_1",
      tax_month_1: "predial_mes_1",
      hoa_month_1: "hoa_mes_1",
      home_insurance_month_1: "seguro_hogar_mes_1",
      PMI_month_1: "seguro_hipotecario_mes_1",
      utilities_plus_assessments_month_1: "servicios_y_cargos_mes_1",
      monthly_fields: "mensuales",
      annual_percent_fields: "porcentajes_anuales",
      one_time_percent_fields: "porcentajes_únicos",
      term_and_years: "plazo_y_duración",
      state_all_unit_gross_rent_ACS_2020_24: "renta_estatal_ACS_2020_24",
      HUD_2br_gross_rent_FY2027: "renta_HUD_2_rec_2027",
      state_owner_home_value_2024: "valor_estatal_2024",
      all_home_types_sale_3mo_to_Nov2026: "venta_tres_meses_a_nov_2026",
    };
    const explain = {
      costs: "Seguros, servicios, cargos y crecimiento son supuestos",
      units: "USD y porcentajes. Flujos mensuales salvo indicación.",
      monthly_fields:
        "renta con servicios, seguro inquilino, HOA, seguro hogar, servicios y cargos",
      annual_percent_fields:
        "tasa, predial, PMI, rendimiento, inflación, crecimiento renta y plusvalía",
      one_time_percent_fields: "enganche, cierre y venta",
      term_and_years: "años",
    };
    for (const row of rows) {
      if (explain[row[0]]) row[1] = explain[row[0]];
      row.forEach((v, i) => {
        if (Object.hasOwn(labels, v)) row[i] = labels[v];
      });
    }
  }
  return rows
    .map((row) =>
      row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
    )
    .join("\r\n");
};
if (typeof module !== "undefined") module.exports = housing;
