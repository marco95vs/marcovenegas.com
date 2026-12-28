function caseStudy(a, r, z, state, d, refresh, replay) {
  const { t, el, usd, pct, num, table, tiles, link, controls } = Insights;
  const hist = Metrics.history(z, state, appreciation);
  const fmt = (x) => usd(x);
  const source = link(hist.source, "FHFA HPI · " + hist.label);
  el("localGrowth").innerHTML =
    "<p>" +
    source +
    " · " +
    t(
      "Annualized growth, Q2 2016 to Q2 2026",
      "Crecimiento anualizado, T2 2016 a T2 2026",
    ) +
    " <b>" +
    pct(hist.annual) +
    "</b>" +
    (hist.label !== state
      ? " · " + state + " " + pct(hist.state)
      : t(" · state fallback", " · referencia estatal")) +
    " · US " +
    pct(hist.national) +
    "</p><p>" +
    t("The model uses ", "El modelo usa ") +
    pct(a.gain) +
    t(
      " annual home growth. Use the past decade as a hypothetical scenario. Future growth is uncertain.",
      " de plusvalía anual. Usa la última década como escenario hipotético. La plusvalía futura es incierta.",
    ) +
    '</p><button type="button" class="mvchip" id="useLocal">' +
    t("Try historical growth", "Probar el crecimiento histórico") +
    '</button> <button type="button" class="mvchip" id="useBase">' +
    t("Use 3% example", "Usar ejemplo del 3%") +
    "</button>";
  el("useLocal").onclick = () => {
    el("gain").value = hist.annual.toFixed(2);
    refresh();
    el("useLocal").focus({ preventScroll: true });
  };
  el("useBase").onclick = () => {
    el("gain").value = 3;
    refresh();
    el("useBase").focus({ preventScroll: true });
  };
  const inputs = controls(
    "houseCase",
    t("When does buying pull ahead?", "¿Cuándo conviene comprar?"),
    [
      [
        "grossPay",
        "Annual household income · $",
        "Ingreso anual del hogar · $",
        100000,
        1,
      ],
      ["monthlySave", "Monthly savings · $", "Ahorro mensual · $", 1500],
      ["setAside", "Already saved · $", "Ahorro actual · $", 0],
    ],
    refresh,
  );
  if (!inputs) return;
  const [income, save, already] = inputs;
  const m = Metrics.compareHouse(
      (input) => housing(input, replay),
      a,
      save,
      already,
    ),
    end = m.end,
    ref = d.stateReference[state];
  if (replay)
    m.deposit = r.down * replay.reduce((v, x) => v * (1 + x / 100), 1);
  const what = (n) =>
    n === null
      ? t("None in 30 years", "No en 30 años")
      : t("Year ", "Año ") + n;
  const label = (n) =>
    Math.abs(n) < 0.5
      ? t("Even", "Empate")
      : (n > 0 ? t("Buy +", "Compra +") : t("Rent +", "Renta +")) +
        usd(Math.abs(n));
  const path = (val) => pct((1200 * val) / income, 1);
  const cross =
    m.first === null
      ? t(
          "Buying stays behind at every year-end through year 30.",
          "Comprar queda por debajo al cierre de cada año hasta el año 30.",
        )
      : t(
          "After selling costs, buying first catches up at the end of year ",
          "Tras descontar los gastos de venta, comprar alcanza a rentar por primera vez al final del año ",
        ) +
        m.first +
        ".";
  const grow = (g) => a.price * (1 + g / 100) ** 30;
  const grossRows = [
    [t("Your rate", "Tu tasa"), a.gain],
    [hist.label, hist.annual],
    ["US", hist.national],
  ].map(([k, g]) => [
    k,
    pct(g),
    fmt(grow(g)),
    fmt(grow(g) - a.price),
    fmt(m.deposit),
  ]);
  let arr = [
    [
      t("Mortgage", "Hipoteca"),
      "rate",
      Math.max(0, a.rate - 1),
      a.rate,
      Math.min(50, a.rate + 1),
    ],
    [
      t("Price growth", "Plusvalía"),
      "gain",
      Math.max(-25, a.gain - 1),
      a.gain,
      Math.min(30, a.gain + 1),
    ],
    [
      t("Stay", "Estancia"),
      "years",
      Math.max(1, a.years - 5),
      a.years,
      Math.min(30, a.years + 5),
    ],
  ];
  const scenario = arr.map(([name, field, ...vals]) => [
    name,
    ...vals.map(
      (v) =>
        (field === "years"
          ? v + t(" yr", v === 1 ? " año" : " años")
          : pct(v)) +
        "<br><b>" +
        label(m.gap(field, v)) +
        "</b>",
    ),
  ]);
  const win = r.end.difference,
    cut = Math.abs(win) < 0.5;
  const decision = cut
    ? t(
        "The balances are effectively tied. Compare flexibility and stability.",
        "Los saldos son casi iguales. Compara flexibilidad y estabilidad.",
      )
    : win > 0
      ? t(
          "Buying leaves more after sale. Check that the upfront cash leaves room for emergencies and that a shorter stay still works.",
          "Comprar deja más al vender. Conserva una reserva para emergencias y revisa qué pasa si te mudas antes.",
        )
      : t(
          "Renting leaves more if you invest the upfront cash and monthly savings. Recheck the result if you would spend those savings instead.",
          "Rentar deja más si inviertes el efectivo inicial y el ahorro mensual. Revisa el resultado si gastarías ese ahorro.",
        );
  el("houseCaseOut").innerHTML =
    '<p class="mvResult">' +
    cross +
    " " +
    t("At your selected horizon", "Al final del plazo elegido") +
    " · <b>" +
    label(win) +
    "</b></p>" +
    tiles([
      [
        t("First break-even", "Primer equilibrio"),
        what(m.first),
        t("Year-end checks, including sale", "Al cierre del año, con venta"),
      ],
      [
        t("Cash to close", "Efectivo para el cierre"),
        usd(r.start),
        t("Down payment + closing", "Enganche y cierre"),
      ],
      [
        t("Years to save the down payment", "Años para el enganche"),
        m.months === null ? "—" : num(m.months / 12, 1),
        t("Target ", "Meta ") +
          usd(r.down) +
          t(" · no growth or closing costs", " · sin rendimientos ni cierre"),
      ],
      [
        t("Month 1 · buy / rent", "Mes 1 · comprar / rentar"),
        path(r.first.own) + " / " + path(r.first.rent),
        t("Share of gross income", "Porcentaje del ingreso bruto"),
      ],
    ]) +
    "<p>" +
    state +
    " · " +
    t(
      "Median monthly gross rent (2020–24)",
      "Renta bruta mensual mediana (2020–24)",
    ) +
    " " +
    usd(ref[0]) +
    " · " +
    t("Median owner value (2024)", "Valor mediano de vivienda propia (2024)") +
    " " +
    usd(ref[1]) +
    ". " +
    t(
      "These state measures cover different homes and dates.",
      "Estos datos estatales cubren viviendas y fechas distintas.",
    ) +
    "</p>" +
    "<h3>" +
    t(
      "30 years · The house versus the down payment",
      "30 años · La vivienda frente al enganche",
    ) +
    "</h3><p>" +
    t("Invest just the down payment of ", "Invierte solo el enganche de ") +
    fmt(r.down) +
    (replay
      ? t(
          " using S&P 500 returns from 1996 to 2025. ",
          " con los rendimientos del S&P 500 de 1996 a 2025. ",
        )
      : t(" at ", " al ") + pct(a.roi) + t(" a year. ", " anual. ")) +
    t(
      "These figures exclude monthly savings, debt and selling costs.",
      "Estas cifras excluyen el ahorro mensual, la deuda y los gastos de venta.",
    ) +
    "</p>" +
    table(
      [
        t("Growth basis", "Referencia"),
        t("Annual", "Anual"),
        t("Home value", "Valor de la casa"),
        t("Appreciation", "Plusvalía"),
        t("Down payment invested", "Enganche invertido"),
      ],
      grossRows,
    ) +
    "<small>" +
    source +
    " · " +
    t(
      "Historical rates repeated for 30 years are hypothetical. A leveraged home and a lump sum have different starting values.",
      "Repetir tasas históricas durante 30 años es hipotético. El valor inicial de la casa financiada difiere del enganche.",
    ) +
    "</small>" +
    "<h3>" +
    t(
      "30 years · Same starting cash and monthly budget",
      "30 años · Mismo efectivo y presupuesto mensual",
    ) +
    "</h3><p>" +
    t(
      "At the selected growth rate, the sale nets ",
      "Con la plusvalía elegida, la venta deja ",
    ) +
    fmt(end.equity) +
    " (" +
    fmt(end.value) +
    " − " +
    fmt(end.balance) +
    " − " +
    fmt(end.sale) +
    "). " +
    t(
      "Both paths invest any monthly savings. The renter starts with the full cash to close.",
      "Ambas opciones invierten el ahorro mensual. Quien renta comienza con el enganche y los gastos de cierre.",
    ) +
    "</p>" +
    tiles([
      [t("Buyer incl. investments", "Compra con inversiones"), fmt(end.owner)],
      [t("Renter portfolio", "Inversión al rentar"), fmt(end.rentFund)],
      [t("30-year advantage", "Ventaja a 30 años"), label(end.difference)],
    ]) +
    "<h3>" +
    t("What changes the answer?", "¿Qué cambia el resultado?") +
    "</h3><p>" +
    t(
      "Each row changes only one input. The dollar amount is the advantage at sale. The stay is capped at 1–30 years.",
      "Cada fila cambia un solo dato. La cifra muestra la ventaja al vender. La estancia va de 1 a 30 años.",
    ) +
    "</p>" +
    table(
      [
        t("Variable", "Variable"),
        t("Lower", "Menor"),
        t("Selected", "Elegido"),
        t("Higher", "Mayor"),
      ],
      scenario,
    ) +
    '<div class="verdict"><strong>' +
    t("Decision at year ", "Decisión en el año ") +
    a.years +
    "</strong>" +
    decision +
    "</div><small>" +
    t(
      "Limits include changing interest rates, taxes on investments, unplanned repairs, unmatched properties and uncertainty about returns. An early lead can reverse.",
      "Hay incertidumbre sobre tasas, impuestos a la inversión, reparaciones, diferencias entre viviendas y rendimientos. La ventaja inicial puede cambiar.",
    ) +
    "</small>";
}
