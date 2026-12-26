// Total returns are percentages for consecutive, complete calendar years.
function performance(row, years, principal = 10000, through = 2025) {
  const [symbol, name, start, returns] = row;
  if (
    start + returns.length < through + 1 ||
    !Number.isInteger(through) ||
    !Number.isInteger(years) ||
    years < 1 ||
    years > through - start + 1
  )
    return null;
  if (!Number.isFinite(principal) || principal <= 0)
    throw RangeError("principal");
  const stop = through - start + 1,
    rates = returns.slice(stop - years, stop),
    growth = [principal];
  for (const r of rates) {
    if (!Number.isFinite(r) || r < -100) throw RangeError("return");
    growth.push(growth.at(-1) * (1 + r / 100));
  }
  const value = growth.at(-1),
    worst = Math.min(...rates);
  return {
    symbol,
    name,
    years,
    first: through - years + 1,
    growth,
    value,
    cagr: 100 * ((value / principal) ** (1 / years) - 1),
    mean: rates.reduce((sum, r) => sum + r, 0) / years,
    worst,
    worstYear: through - years + 1 + rates.indexOf(worst),
    losses: rates.filter((r) => r < 0).length,
  };
}
function marketCSV(data, principal, endYear = data.through, es = false) {
  const columns = [
    "symbol",
    "name",
    "first_year",
    "last_year",
    "years",
    "initial_usd",
    "final_usd",
    "cagr_pct",
    "mean_pct",
    "worst_pct",
    "worst_year",
    "loss_years",
    "source",
  ];
  const rows = [
    es
      ? [
          "símbolo",
          "nombre",
          "primer_año",
          "último_año",
          "años",
          "inversión_inicial_usd",
          "saldo_final_usd",
          "tasa_compuesta_pct",
          "media_pct",
          "peor_rendimiento_pct",
          "peor_año",
          "años_con_pérdidas",
          "fuente",
        ]
      : columns,
  ];
  for (const row of data.rows) {
    for (const years of data.periods) {
      const v = performance(row, years, principal, endYear);
      if (v)
        rows.push([
          v.symbol,
          v.name,
          v.first,
          endYear,
          years,
          principal,
          v.value.toFixed(2),
          v.cagr.toFixed(4),
          v.mean.toFixed(4),
          v.worst,
          v.worstYear,
          v.losses,
          row[4],
        ]);
    }
  }
  return rows
    .map((r) =>
      r.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
    )
    .join("\r\n");
}
if (typeof module !== "undefined") module.exports = { performance, marketCSV };
