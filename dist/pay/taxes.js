// Annual single-filer planning model. See tax.json for bracket thresholds and sources.
const Taxes = (() => {
  function scale(amount, brackets) {
    return brackets.reduce(
      (sum, [floor, pct], i) =>
        sum +
        (Math.max(
          0,
          Math.min(amount, brackets[i + 1]?.[0] ?? Infinity) - floor,
        ) *
          pct) /
          100,
      0,
    );
  }
  function stateTax(d, st, gross) {
    const rule = d.states[st];
    let deduct = rule.adjustment;
    if (st === "SC")
      deduct *= Math.min(1, Math.max(0, (95000 - gross) / 55000));
    const taxable = Math.max(0, gross - deduct);
    let income = scale(taxable, rule.brackets);
    if (st === "OH" && taxable > 26050) income += 332;
    if (st === "CA") income = Math.max(0, income - 158);
    return income;
  }
  function calculate(d, st, gross, local = "", custom = 0) {
    if (!Object.hasOwn(d.states, st) || !Number.isFinite(gross) || gross < 0)
      throw Error("Invalid state or earnings");
    const federal = scale(gross - d.federal.adjustment, d.federal.brackets);
    const ss = Math.min(gross, d.socialCap) * 0.062;
    const medicare = gross * 0.0145 + Math.max(0, gross - 200000) * 0.009;
    const disability = st === "CA" ? gross * 0.013 : 0;
    const city =
      st === "CA" || local === "none"
        ? 0
        : local === "nyc" && st === "NY"
          ? scale(gross - 8000, d.nyc)
          : local === "phil" && st === "PA"
            ? (gross * (0.0374 + 0.03735)) / 2
            : local === "other" &&
                Number.isFinite(custom) &&
                custom >= 0 &&
                custom <= 15
              ? (gross * custom) / 100
              : null;
    const income = stateTax(d, st, gross);
    const average =
      Object.keys(d.states)
        .filter((k) => k !== "DC")
        .reduce((sum, k) => sum + stateTax(d, k, gross), 0) / 50;
    const net =
      gross - federal - ss - medicare - disability - income - (city ?? 0);
    return {
      gross,
      net,
      federal,
      ss,
      medicare,
      disability,
      city,
      income,
      average,
    };
  }
  return { scale, calculate, stateTax };
})();
if (typeof module !== "undefined") module.exports = Taxes;
