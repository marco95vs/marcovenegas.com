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
        interest: totalInterest,
      });
    }
  }
  return { down, start, principal, pi, first, years, end: years.at(-1) };
}
if (typeof module !== "undefined") module.exports = housing;
