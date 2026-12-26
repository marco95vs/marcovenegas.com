// Dollar comparisons at month 36. Deposits and bills occur at month end.
const choices = {
  raise(gross, tax, moreRent, commute) {
    const net = gross * (1 - tax / 100),
      monthly = net / 12 - moreRent - commute;
    return {
      net,
      monthly,
      annual: monthly * 12,
      threshold: net / 12 - commute,
    };
  },
  spending(cup, days, payment, cut) {
    const coffee = cup * days,
      car = payment - cut;
    return { coffee, car, difference: car - coffee };
  },
  wait(capital, rate, savings) {
    const now = capital * (1 + rate / 100) ** 3,
      later = capital * (1 + savings / 100) ** 3;
    return { now, later, delta: now - later };
  },
  purchase(price, appreciation, savings, rent, owner) {
    // At year three both hold the same home. A buyer who waits also pays rent.
    const rate = (1 + savings / 100) ** (1 / 12) - 1;
    let reserve = price;
    for (let i = 0; i < 36; i++) reserve = reserve * (1 + rate) + owner - rent;
    const future = price * (1 + appreciation / 100) ** 3;
    return { future, reserve, delta: future - reserve };
  },
};
if (typeof module !== "undefined") module.exports = choices;
