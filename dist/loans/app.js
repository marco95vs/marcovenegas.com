const rateParameter = new URLSearchParams(location.search).get("rate");
const rateInput =
  rateParameter &&
  /^\d{1,2}(?:\.\d{1,2})?$/.test(rateParameter) &&
  Number(rateParameter) <= 20
    ? Number(rateParameter)
    : 11;
let es = 0,
  m = location.hash === "#cash" ? 1 : location.hash === "#debt" ? 2 : 0,
  defaults = [
    [30000, 60, 7.54, 11],
    [30000, 60, 7.54, 5],
    [10000, 36, 18, 6],
  ],
  data = defaults.map((x) => x.slice()),
  csv;
data[0][3] = rateInput;
const $ = (s) => document.querySelector(s),
  t = (a, b) => (es ? b : a),
  colors = ["#8bdcff", "#beaaff"],
  dot = (i) => '<i class=dot style="--c:' + colors[i] + '"></i>',
  money = (v, k = 2) =>
    new Intl.NumberFormat(es ? "es-US" : "en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: k,
      maximumFractionDigits: k,
    }).format(v);
function language(l) {
  es = l;
  const url = new URL(location.href);
  url.hash = ["", "cash", "debt"][m];
  if (url.href !== location.href) history.replaceState(null, "", url);
  document.documentElement.lang = l ? "es" : "en";
  document
    .querySelectorAll("#lang button")
    .forEach((el, i) => (el.className = i === l ? "on" : ""));
  $("#home").href = es ? "/?lang=es" : "/";
  document.title =
    t("Loan comparison", "Comparador de préstamos") + " | Marco Venegas";
  $("h1").textContent = t(
    "What does borrowing cost you?",
    "¿Cuánto te cuesta pedir prestado?",
  );
  $("#intro").textContent = [
    t(
      "Enter the same loan amount and term for two offers. Change the annual rates to compare monthly payments and total interest.",
      "Usa el mismo monto y plazo para dos ofertas. Cambia las tasas anuales para comparar las mensualidades y los intereses totales.",
    ),
    t(
      "Would you pay in full today or take a loan and invest the cash? Try a lower return to see if the answer changes.",
      "¿Pagarías de contado o pedirías un préstamo para invertir el dinero? Prueba un rendimiento menor para ver si cambia el resultado.",
    ),
    t(
      "Compare paying off the balance today with investing the same amount and making monthly payments. Investment returns can vary.",
      "Compara liquidar la deuda hoy con invertir ese mismo monto y pagar la deuda en mensualidades. El rendimiento puede variar.",
    ),
  ][m];
  $(".tabs").innerHTML = [
    t("Compare rates", "Comparar tasas"),
    t("Cash vs. financing", "Contado o crédito"),
    t("Debt vs. investing", "Deuda o inversión"),
  ]
    .map(
      (x, i) =>
        '<button aria-pressed="' +
        (m === i) +
        '" class="' +
        (m === i ? "on" : "") +
        '" onclick="m=' +
        i +
        ";language(es);document.querySelector('.tabs .on').focus({preventScroll:true})\">" +
        icon(i) +
        x +
        "</button>",
    )
    .join("");
  let labels = [
    [
      t("Loan amount", "Monto del préstamo"),
      t("Purchase price", "Precio de compra"),
      t("Debt balance", "Saldo de la deuda"),
    ][m],
    t("Term in months", "Plazo en meses"),
    m
      ? t("Loan rate", "Tasa anual")
      : t("Offer A · annual rate", "Oferta A · tasa anual"),
    m
      ? t("Annual return", "Rendimiento anual")
      : t("Offer B · annual rate", "Oferta B · tasa anual"),
  ];
  function field(i) {
    return (
      "<div><div class=label><label for=f" +
      i +
      ">" +
      (i > 1 && !m ? dot(i - 2) : "") +
      labels[i] +
      "</label>" +
      (i === 3 && m ? tip() : "") +
      "</div><div class=field>" +
      (i === 0 ? "$" : "") +
      "<input required id=f" +
      i +
      ' type=number step="' +
      (i === 1 ? 1 : 0.01) +
      '" min="' +
      [1, 1, 0, m ? -99 : 0][i] +
      '" max="' +
      [10000000, 360, 100, 100][i] +
      '" value="' +
      data[m][i] +
      '" oninput="update()">' +
      (i > 1 ? "%" : "") +
      "</div></div>"
    );
  }
  $("#inputs").innerHTML =
    "<div class=row><h2>" +
    t("Your scenario", "Tu escenario") +
    '</h2><button class=link onclick="data[m]=defaults[m].slice();language(es)">' +
    t("Reset", "Restablecer") +
    "</button></div>" +
    field(0) +
    field(1) +
    '<input aria-label="' +
    labels[1] +
    '" id=term type=range min=1 max=120 value="' +
    data[m][1] +
    '" oninput="document.querySelector(\'#f1\').value=this.value;update()"><div class=pair>' +
    field(2) +
    field(3) +
    "</div><div class=note>" +
    (m
      ? t(
          "Annual rates, compounded monthly. Investment returns are hypothetical and can be negative.",
          "Tasas anuales con capitalización mensual. El rendimiento es hipotético y puede ser negativo.",
        )
      : t(
          "<b>Market reference</b><br>7.54% annual rate for 60-month new-car loans at US commercial banks, August 2026. Rate B is illustrative.",
          "<b>Referencia de mercado</b><br>Tasa anual del 7.54% para autos nuevos a 60 meses en bancos comerciales de EE. UU., agosto de 2026. La tasa B inicial es ilustrativa.",
        ) +
        ' <a href="https://fred.stlouisfed.org/series/RIFLPBCIANM60NM" target="_blank" rel="noopener">FRED</a>') +
    "</div>";
  bindTip();
  $("main summary").textContent = t("How the math works", "Cómo se calcula");
  $("#method").innerHTML =
    "<p>" +
    t(
      "All amounts are in US dollars. Fixed monthly payment = principal × r ÷ [1 − (1 + r)⁻ⁿ], where r is the annual rate divided by 12 in decimal form and n is the number of months. At zero interest, divide principal by n. Interest accrues on the outstanding balance. Values are rounded only for display.",
      "Todos los montos se expresan en dólares estadounidenses. Pago mensual fijo = capital × r ÷ [1 − (1 + r)⁻ⁿ]. La tasa mensual r equivale a la tasa anual en decimales dividida entre 12 y n es el plazo en meses. Sin intereses, se divide el capital entre n. Se calculan intereses sobre el saldo pendiente. Solo se redondea al mostrar los resultados.",
    ) +
    "</p><p>" +
    (m
      ? t(
          "Both paths start with cash equal to the full balance and the same monthly budget. Pay now and invest each avoided payment at month-end, or invest the cash immediately and make monthly payments. The chart subtracts remaining debt from investments. Asset value is identical on both paths. Assumes constant returns and excludes taxes, fees and liquidity needs.",
          "Ambas opciones parten del mismo efectivo y presupuesto mensual. Paga ahora e invierte cada mensualidad al final del mes, o invierte el efectivo hoy y paga a plazos. La gráfica resta la deuda pendiente de la inversión. El activo vale lo mismo en ambas opciones. Se suponen rendimientos constantes sin impuestos, comisiones ni necesidades de liquidez.",
        )
      : t(
          "Compare two annual interest rates on the same loan, excluding fees and taxes. The historical benchmark is not a personal quote. No credit score is used to predict an offer.",
          "Se comparan dos tasas anuales para el mismo préstamo sin comisiones ni impuestos. La referencia histórica no es una oferta personalizada. No se estima una oferta a partir del puntaje crediticio.",
        )) +
    "</p>";
  $("footer").innerHTML =
    "<span>" +
    t(
      "By Marco Venegas · Educational use only",
      "Por Marco Venegas · Solo con fines educativos",
    ) +
    "</span>" +
    t(
      "Calculations stay in your browser.",
      "Los cálculos se realizan en tu navegador.",
    );
  update();
}
function update() {
  Insights.dollars(["f0"]);
  $("#loanCase").hidden = true;
  const animate = $("#results").dataset.mode !== String(m);
  $("#results").dataset.mode = m;
  $("#results").classList.toggle("instant", !animate);
  let f = [0, 1, 2, 3].map((i) => $("#f" + i));
  if (f.some((x) => !x.validity.valid)) {
    $("#results").textContent = t(
      "Check the highlighted inputs. Enter an amount from $1 to $10 million, 1–360 whole months and rates up to 100%. Only returns may be negative (minimum −99%).",
      "Revisa los campos. Ingresa de $1 a $10 millones, de 1 a 360 meses enteros y tasas de hasta 100%. Solo el rendimiento puede ser negativo (mínimo −99%).",
    );
    return;
  }
  let [p, n, a, b] = (data[m] = f.map((x) => +x.value));
  $("#term").max = Math.max(n, 120);
  $("#term").value = n;
  let {
      installment: A,
      alternative: B,
      interest: u,
      secondInterest: v,
      schedule: rows,
    } = calc(m, p, n, a, b),
    [, x, y] = rows.at(-1),
    diff = m ? x - y : y - x,
    win = diff >= 0 ? 0 : 1;
  $("#loanCase").hidden = false;
  More.loan(p, n, a, A, u, update);
  let names = m
    ? [
        m === 1
          ? t("Pay cash", "Al contado")
          : t("Pay off debt", "Liquidar deuda"),
        m === 1 ? t("Finance", "Financiar") : t("Invest now", "Invertir hoy"),
      ]
    : [
        t("Offer A · annual rate", "Oferta A · tasa anual") + " · " + a + "%",
        t("Offer B · annual rate", "Oferta B · tasa anual") + " · " + b + "%",
      ];
  let title =
    Math.abs(diff) < 0.005
      ? t("Both scenarios are equal", "Ambos escenarios son iguales")
      : m
        ? names[win] + t(" · Projected advantage", " · Ventaja estimada")
        : names[win] + t(" saves you", " te ahorra");
  let subtitle =
    Math.abs(diff) < 0.005
      ? t(
          "No difference to the nearest cent.",
          "Sin diferencia al redondear a centavos.",
        )
      : m
        ? t(
            "Projected investment difference after " +
              n +
              " months, once the loan is paid off.",
            "Diferencia estimada entre inversiones al liquidar el préstamo en " +
              n +
              " meses.",
          )
        : t(
            money(Math.abs(A - B)) + " less each month for " + n + " months",
            money(Math.abs(A - B)) + " menos al mes durante " + n + " meses",
          );
  let metric = m
    ? t("Investments minus remaining debt", "Inversión menos deuda pendiente")
    : t("Cumulative interest", "Interés acumulado");
  let table = m
    ? [
        [t("Paid today", "Pago inicial"), p, 0],
        [t("Monthly loan payment", "Pago mensual del crédito"), 0, A],
        [t("Total interest", "Intereses totales"), 0, u],
        [
          m === 1
            ? t("Total purchase cost", "Costo total de compra")
            : t("Total debt payments", "Total pagado por la deuda"),
          p,
          p + u,
          "em",
        ],
        [t("Invested today", "Inversión inicial"), 0, p],
        [t("Invested each month", "Inversión mensual"), A, 0],
        [t("Total contributions", "Aportaciones totales"), n * A, p],
        [t("Investment gain or loss", "Ganancia o pérdida"), x - n * A, y - p],
        [
          t("Investment balance at month ", "Saldo invertido en el mes ") + n,
          x,
          y,
          "em end",
        ],
      ]
    : [
        [t("Monthly payment", "Pago mensual"), A, B],
        [t("Total interest", "Interés total"), u, v],
        [t("Total paid", "Pago total"), p + u, p + v, "em"],
      ];
  let note = m
    ? t(
        "Both options start with " +
          money(p) +
          " and the same monthly budget of " +
          money(A) +
          ". Pay now and invest that monthly amount, or invest the lump sum today and use the monthly budget for loan payments. The ending balance is money in investments. " +
          (m === 1
            ? "Both options leave you owning the same item. Its value is excluded."
            : ""),
        "Ambas opciones parten de " +
          money(p) +
          " y un presupuesto mensual de " +
          money(A) +
          ". Paga hoy e invierte esa cantidad cada mes, o invierte el capital hoy y usa el presupuesto mensual para pagar el crédito. El saldo final es el dinero invertido. " +
          (m === 1
            ? "En ambos casos conservas el mismo bien. Su valor se excluye."
            : ""),
      )
    : "";
  const topNote =
    Math.abs(diff) < 0.005
      ? t(
          "Both options end at the same amount.",
          "Ambas opciones terminan con el mismo monto.",
        )
      : m
        ? t(
            "The projected balance is higher with this choice — ",
            "El saldo estimado es mayor con esta opción — ",
          ) +
          names[win] +
          "."
        : names[win] +
          t(" reduces your payment by ", " reduce tu pago en ") +
          money(Math.abs(A - B)) +
          t(" per month.", " al mes.");
  $("#results").innerHTML =
    "<p class=mvTake>" +
    topNote +
    "</p><div class=hero aria-live=polite><div>" +
    title +
    "</div><b>" +
    money(Math.abs(diff)) +
    "</b><span>" +
    subtitle +
    "</span></div><div class=chart><div class=row><h2>" +
    metric +
    '</h2><button class=link onclick="downloadCSV()">' +
    t("Export CSV", "Exportar CSV") +
    "</button></div><div class=legend>" +
    names.map((s, i) => "<span class=key>" + dot(i) + s + "</span>").join("") +
    '</div><div class=plot><svg id=chart tabindex="0" role=slider aria-label="' +
    metric +
    '" aria-valuemin="0" aria-valuemax="' +
    n +
    '"></svg><div hidden class=peek></div></div><table><tr><th>USD</th><th>' +
    dot(0) +
    names[0] +
    "</th><th>" +
    dot(1) +
    names[1] +
    "</th></tr>" +
    table
      .map(
        ([k, l, r, c]) =>
          '<tr class="' +
          (c || "") +
          '"><td>' +
          k +
          "</td><td>" +
          money(Math.abs(l) < 0.005 ? 0 : l) +
          "</td><td>" +
          money(Math.abs(r) < 0.005 ? 0 : r) +
          "</td></tr>",
      )
      .join("") +
    "</table>" +
    (note ? "<p class=explain>" + note + "</p>" : "") +
    "</div>";
  const decision = document.createElement("div");
  decision.className = "verdict";
  decision.innerHTML =
    "<strong>" +
    t("What to check before choosing", "Antes de decidir") +
    "</strong>";
  decision.append(
    Math.abs(diff) < 0.005
      ? t(
          "Both paths finish even. Compare fees, available cash and the flexibility to pay early.",
          "Ambas opciones terminan iguales. Compara comisiones, liquidez y flexibilidad de pago anticipado.",
        )
      : (m
          ? win === 0
            ? m === 1
              ? t("Paying cash", "Pagar al contado")
              : t("Paying off the debt", "Liquidar la deuda")
            : m === 1
              ? t("Financing the purchase", "Financiar la compra")
              : t("Investing now", "Invertir hoy")
          : names[win]) +
          (m
            ? t(" leaves you with ", " te deja ")
            : t(" saves you ", " te ahorra ")) +
          money(Math.abs(diff)) +
          (m
            ? t(" more after ", " más después de ")
            : t(" in interest over ", " en intereses durante ")) +
          n +
          t(" months. ", " meses. ") +
          (!m
            ? t(
                "This also frees up " +
                  money(Math.abs(A - B)) +
                  " each month. Check that fees and early payment penalties do not erase the savings.",
                "También libera " +
                  money(Math.abs(A - B)) +
                  " al mes. Comprueba que las comisiones y penalizaciones por pago anticipado no eliminen el ahorro.",
              )
            : win === 0
              ? t(
                  "Paying today avoids interest and monthly bills. Keep enough cash for emergencies and invest the freed-up payments to match this projection.",
                  "Pagar hoy evita intereses y pagos mensuales. Conserva un fondo de emergencia e invierte los pagos liberados para alcanzar esta proyección.",
                )
              : t(
                  "This depends on earning the assumed return while paying " +
                    money(A) +
                    " every month. Try a lower return and check that payments fit your budget even if investments fall.",
                  "Depende de lograr el rendimiento supuesto mientras pagas " +
                    money(A) +
                    " cada mes. Prueba un rendimiento menor y confirma que puedas pagar aunque la inversión pierda valor.",
                )),
  );
  $("#results").append(decision);
  csv = [
    [
      t("Month", "Mes"),
      ...names.map((z) => metric + " USD " + z),
      t("Principal USD", "Capital USD"),
      t("Term months", "Plazo meses"),
      t("Loan rate %", "Tasa anual %"),
      m
        ? t("Annual return %", "Rendimiento anual %")
        : t("Rate B %", "Tasa B %"),
    ],
    ...rows.map(([i, x, y]) => [i, x.toFixed(2), y.toFixed(2), p, n, a, b]),
  ]
    .map((r) => r.join(","))
    .join("\r\n");
  let w = $("#chart").clientWidth,
    L = 53,
    R = w - 13,
    vals = rows.flatMap((r) => r.slice(1)),
    hi = Math.max(...vals) || 1,
    lo = Math.min(...vals),
    X = (i) => L + ((R - L) * i) / n,
    Y = (z) => 15 + (138 * (hi - z)) / (hi - lo || 1),
    fmt = new Intl.NumberFormat("en-US", {
      notation: "compact",
      maximumFractionDigits: 1,
    });
  let svg = "",
    label = (x, y, s, anchor) =>
      '<text x="' +
      x +
      '" y="' +
      y +
      '" text-anchor="' +
      anchor +
      '" fill="#a4ada8" font-size="12">' +
      s +
      "</text>";
  for (let j = 0; j <= 4; j++) {
    let y = 15 + j * 34.5;
    svg +=
      '<path d="M' +
      L +
      " " +
      y +
      "H" +
      R +
      '" stroke="#343e38" stroke-dasharray="4 3"/>' +
      label(L - 7, y + 4, "$" + fmt.format(hi - ((hi - lo) * j) / 4), "end");
  }
  let ticks = Math.min(n, w < 400 ? 3 : 5);
  for (let j = 0; j <= ticks; j++) {
    let i = Math.round((n * j) / ticks);
    svg += label(
      X(i),
      175,
      i === 0 ? t("Month 0", "Mes 0") : i,
      j === ticks ? "end" : "middle",
    );
  }
  let graph = $("#chart"),
    peek = $(".peek");
  graph.innerHTML =
    "<defs>" +
    colors
      .map(
        (c, i) =>
          '<linearGradient id="g' +
          i +
          '" x1="0" y1="0" x2="0" y2="1"><stop stop-color="' +
          c +
          '" stop-opacity=".18"/><stop offset="1" stop-color="' +
          c +
          '" stop-opacity="0"/></linearGradient>',
      )
      .join("") +
    "</defs>" +
    svg +
    '<g class="lines">' +
    colors
      .map((c, i) => {
        const d = rows.map((r) => X(r[0]) + "," + Y(r[i + 1])).join(" ");
        return (
          '<polygon points="' +
          L +
          "," +
          Y(0) +
          " " +
          d +
          " " +
          R +
          "," +
          Y(0) +
          '" fill="url(#g' +
          i +
          ')"/><polyline points="' +
          d +
          '" fill="none" stroke="' +
          c +
          '" stroke-width="2.5"/><circle cx="' +
          R +
          '" cy="' +
          Y(rows.at(-1)[i + 1]) +
          '" r="4" fill="' +
          c +
          '"/>'
        );
      })
      .join("") +
    '</g><g id="cursor"></g>';
  let pos = n;
  function inspect(i, visible = true) {
    pos = Math.min(n, Math.max(0, i));
    let [month, l, r] = rows[pos],
      xx = X(pos);
    let desc = t("Month ", "Mes ") + month;
    graph.setAttribute("aria-valuenow", pos);
    graph.setAttribute(
      "aria-valuetext",
      desc + " " + names[0] + " " + money(l) + " " + names[1] + " " + money(r),
    );
    peek.hidden = !visible;
    $("#cursor").innerHTML = visible
      ? '<path d="M' +
        xx +
        ' 12V153" stroke="#bfc8c3" stroke-dasharray="3 3"/>' +
        [l, r]
          .map(
            (v, j) =>
              '<circle cx="' +
              xx +
              '" cy="' +
              Y(v) +
              '" r="5" fill="' +
              colors[j] +
              '" stroke="#141716" stroke-width="2"/>',
          )
          .join("")
      : "";
    if (!visible) return;
    peek.innerHTML =
      desc +
      [l, r]
        .map((v, j) => "<div>" + dot(j) + names[j] + " " + money(v) + "</div>")
        .join("");
    peek.style.left =
      Math.max(
        0,
        Math.min(
          w - peek.offsetWidth,
          xx > w / 2 ? xx - peek.offsetWidth - 10 : xx + 10,
        ),
      ) + "px";
  }
  inspect(n, false);
  graph.onpointermove = graph.onpointerdown = (e) =>
    inspect(
      Math.round(
        ((e.clientX - graph.getBoundingClientRect().left - L) / (R - L)) * n,
      ),
    );
  graph.onpointerleave = (e) => {
    if (e.pointerType === "mouse") inspect(pos, false);
  };
  graph.onblur = () => inspect(pos, false);
  graph.onkeydown = (e) => {
    let v = {
      ArrowLeft: pos - 1,
      ArrowRight: pos + 1,
      Home: 0,
      End: n,
      Escape: pos,
    }[e.key];
    if (v !== undefined) {
      e.preventDefault();
      inspect(v, e.key !== "Escape");
    }
  };
}
function downloadCSV() {
  let link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
  );
  link.download =
    ["loan-rates", "cash-vs-financing", "debt-vs-investing"][m] + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}
function icon(i) {
  return (
    '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    [
      "M4 20V10h5v10zM15 20V4h5v16z",
      "M3 5h18v14H3zM3 10h18M7 15h3",
      "M3 19h18M4 15l5-6 4 3 7-8M15 4h5v5",
    ][i] +
    '"/></svg>'
  );
}
function tip() {
  return (
    '<span class=tip><button type=button class=info aria-label="' +
    t("About annual return", "Sobre el rendimiento anual") +
    '" aria-describedby=help aria-expanded=false>i</button><span hidden id=help role=tooltip class=bubble>' +
    t(
      "The annual rate you assume your investments earn. At 6%, we apply 0.5% each month. Paying now lets you invest each avoided payment at month-end. Financing lets you invest the full amount today. Returns can be negative. Taxes and fees are excluded.",
      "La tasa anual que supones que ganarán tus inversiones. Con un 6% aplicamos un 0.5% mensual. Al pagar hoy, inviertes cada pago evitado al final del mes. Con crédito, inviertes el monto completo hoy. Puedes perder dinero. Se excluyen impuestos y comisiones.",
    ) +
    "</span></span>"
  );
}
function bindTip() {
  const el = $(".info"),
    box = $("#help");
  if (!el) return;
  let pinned = false;
  const show = (open) => {
    box.hidden = !open;
    if (open) {
      box.style.transform = "";
      const r = box.getBoundingClientRect();
      box.style.transform =
        "translateX(" +
        Math.max(12 - r.left, Math.min(0, window.innerWidth - r.right - 12)) +
        "px)";
    }
    el.setAttribute("aria-expanded", open);
  };
  el.onpointerenter = (e) => {
    if (e.pointerType === "mouse") show(true);
  };
  el.onpointerleave = () => {
    if (!pinned) show(false);
  };
  el.onfocus = () => show(true);
  el.onclick = () => show((pinned = !pinned));
  el.onblur = () => show((pinned = false));
  el.onkeydown = (e) => {
    if (e.key === "Escape") show((pinned = false));
  };
}
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest(".tip") && $(".info")) $(".info").onblur();
});
window.onresize = update;
const sharedMode = MV.saved.get("mode");
if (["0", "1", "2"].includes(sharedMode)) m = +sharedMode;
language(new URLSearchParams(location.search).get("lang") === "es" ? 1 : 0);
const loanFields = ["f0", "f1", "f2", "f3"];
MV.restore(loanFields);
update();
MV.share("results", () =>
  loanFields.every((k) => $("#" + k).validity.valid)
    ? { mode: m, ...MV.collect([...loanFields, "loanIncome", "loanExtra"]) }
    : null,
);
