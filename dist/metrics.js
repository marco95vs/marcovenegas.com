// Cross-tool measures. Run with node test.js or use in the browser.
const Metrics = (() => {
  function history(z, state, d) {
    const pre = z.slice(0, 3),
      local = d.prefix[pre],
      regional = local?.[1] === state;
    const stateRow = d.states[state],
      pct = regional ? local[0] : (stateRow?.[0] ?? d.us);
    const rate = (x) => 100 * (Math.pow(1 + x / 100, 1 / 10) - 1);
    return {
      label: regional ? pre + "xx" : stateRow ? state : "US",
      source: d.source + (regional ? pre : (stateRow?.[1] ?? "921")),
      pct,
      annual: rate(pct),
      national: rate(d.us),
      state: stateRow ? rate(stateRow[0]) : null,
    };
  }
  function compareHouse(model, a, save, already) {
    const thirty = model({ ...a, years: 30 }),
      end = thirty.end;
    const first = thirty.years.find((x) => x.difference >= -1e-6)?.year ?? null;
    const left = Math.max(0, thirty.down - already);
    return {
      first,
      end,
      deposit: thirty.down * (1 + a.roi / 100) ** 30,
      months: left === 0 ? 0 : save ? Math.ceil(left / save - 1e-10) : null,
      gap: (field, value) => model({ ...a, [field]: value }).end.difference,
    };
  }
  function quicker(p, n, rate, extra, scheduled) {
    let balance = p,
      total = 0,
      months = 0;
    while (months < n && balance > 1e-7) {
      const fee = (balance * rate) / 1200;
      total += fee;
      balance = Math.max(0, balance + fee - scheduled - extra);
      months++;
    }
    return { months, saved: n - months, interest: total };
  }
  function payback(premium, savings) {
    return !premium ? 0 : savings > 1e-9 ? premium / savings : null;
  }
  function risk(a, cpi) {
    let peak = 0,
      at = 0,
      bottom = 0,
      drop = 0;
    const g = a.growth;
    for (let i = 1; i < g.length; i++) {
      if (g[i] >= g[peak]) peak = i;
      const fall = g[peak] ? g[i] / g[peak] - 1 : 0;
      if (fall < drop) {
        drop = fall;
        bottom = i;
        at = peak;
      }
    }
    const back = g.findIndex((v, i) => i > bottom && v >= g[at] * (1 - 1e-12));
    const year = a.first - 1;
    return {
      real:
        100 *
        ((((a.value / g[0]) * cpi[year]) / cpi[year + a.years]) **
          (1 / a.years) -
          1),
      drop: 100 * drop,
      peak: year + at,
      trough: year + bottom,
      recovery: !drop ? 0 : back < 0 ? null : back - bottom,
    };
  }
  function wages(job, place) {
    const state = job.states[place.state],
      city = place.region.split(/[-,]/)[0];
    const match = (job.areas[place.state] || []).find(
      (r) => r[0].split(/[-,]/)[0] === city,
    );
    return {
      values: match ? match.slice(1) : state || job.us,
      level: match ? match[0] : state ? place.name : "US",
      state,
      us: job.us,
    };
  }
  return { history, compareHouse, quicker, payback, risk, wages };
})();
if (typeof module !== "undefined") module.exports = Metrics;
