"use strict";
const $ = (id) => document.getElementById(id),
  windows = [10, 20, 30, 40, 50];
const copy = [...document.querySelectorAll("[data-es]")].map((el) => [
  el,
  el.textContent,
]);
let es = new URLSearchParams(location.search).get("lang") === "es",
  n = 10,
  data,
  current = [];
const t = (en, sp) => (es ? sp : en);
const pct = (x) => (x > 0 ? "+" : "") + x.toFixed(2) + "%";
const usd = (v) =>
  v.toLocaleString(t("en-US", "es-US"), {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
const label = (s) => (s === "SP500" ? "S&P 500" : s);
const buttons = windows.map((years) => {
  const b = document.createElement("button");
  b.onclick = () => {
    n = years;
    $("cursor").max = n;
    $("cursor").value = n;
    render();
  };
  $("windows").append(b);
  return b;
});
function inspect() {
  if (!current.length) return;
  const i = +$("cursor").value;
  const x = (+$("graph").dataset.width * i) / n;
  const line = $("graph").querySelector("#marker");
  if (!line) return;
  line.setAttribute("x1", x);
  line.setAttribute("x2", x);
  const year = data.through - n + i;
  $("readout").innerHTML =
    "<b>" +
    (i ? year : t("Start", "Inicio")) +
    "</b>" +
    current
      .map(
        (s) =>
          "<span>" + label(s.symbol) + " · " + usd(s.growth[i]) + "</span>",
      )
      .join("");
  $("cursor").setAttribute(
    "aria-valuetext",
    $("readout").innerText.replaceAll("\n", " "),
  );
}
function plot() {
  const svg = $("graph"),
    w = svg.clientWidth,
    h = svg.clientHeight;
  if (!w || !current.length) return;
  const axis = w < 480 ? 58 : 72,
    width = w - axis - 12,
    height = h - 42;
  svg.dataset.width = width;
  const peak = Math.max(...current.flatMap((s) => s.growth));
  const top = peak * 1.05,
    y = (v) => height * (1 - v / top);
  const compact = (v) =>
    v >= 1e9
      ? "$" + (v / 1e9).toFixed(1) + "B"
      : v >= 1e6
        ? "$" + (v / 1e6).toFixed(1) + "M"
        : v >= 1000
          ? "$" + (v / 1000).toFixed(1) + "k"
          : usd(v);
  const parts = [
    '<g transform="translate(' + axis + ',14)" font-size="12" fill="#b1c0d9">',
  ];
  for (let j = 0; j <= 4; j++) {
    const v = (top * j) / 4;
    parts.push(
      '<path d="M0 ' +
        y(v) +
        "h" +
        width +
        '" stroke="#304058"/><text x="-8" y="' +
        (y(v) + 4) +
        '" text-anchor="end">' +
        compact(v) +
        "</text>",
    );
  }
  const count = w < 480 ? 2 : 5;
  for (let j = 0; j <= count; j++)
    parts.push(
      '<text x="' +
        (width * j) / count +
        '" y="' +
        (height + 22) +
        '" text-anchor="' +
        (!j ? "start" : j === count ? "end" : "middle") +
        '">' +
        (data.through - n + (j * n) / count) +
        "</text>",
    );
  for (const s of current) {
    const secondary = s.symbol === $("second").value;
    const path = s.growth
      .map(
        (v, k) =>
          (k ? "L" : "M") +
          ((width * k) / n).toFixed(2) +
          " " +
          y(v).toFixed(2),
      )
      .join(" ");
    parts.push(
      '<path fill="none" stroke="' +
        (secondary ? "#b8a7ff" : "#8bdcff") +
        '" ' +
        (secondary ? 'stroke-dasharray="8 4"' : "") +
        ' d="' +
        path +
        '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    );
  }
  svg.innerHTML =
    parts.join("") +
    '<line id="marker" y1="0" y2="' +
    height +
    '" stroke="#fff" opacity=".6"/></g>';
  svg.setAttribute(
    "aria-label",
    t("Year-end investment balances, ", "Saldos al cierre de cada año, ") +
      $("dates").textContent,
  );
  inspect();
}
function panels(selected) {
  const values = selected.map((row) =>
    performance(row, n, $("amount").valueAsNumber, data.through),
  );
  current = values.filter(Boolean);
  $("chart").hidden = !current.length;
  $("summaries").innerHTML = selected
    .map(([sym, name, start, r, url], i) => {
      const a = values[i];
      const head =
        '<div class="card"><a rel="noopener noreferrer" href="' +
        url +
        '" target="_blank">' +
        label(sym) +
        " ↗</a>";
      if (!a)
        return (
          head +
          '<div class="end">' +
          t("Insufficient history", "Historial insuficiente") +
          "</div><p>" +
          t("Full years available since ", "Años completos desde ") +
          start +
          t(
            ". Choose a shorter period or a different ticker.",
            ". Elige un plazo más corto u otro símbolo.",
          ) +
          "</p></div>"
        );
      return (
        head +
        '<span class="big">' +
        pct(a.cagr) +
        "</span><p>" +
        t("per year, compounded", "anual compuesto") +
        '</p><div class="end">' +
        usd(a.value) +
        "</div><p>" +
        t("Simple average", "Media simple") +
        " <b>" +
        pct(a.mean) +
        "</b><br>" +
        t("Worst year", "Peor año") +
        " · " +
        a.worstYear +
        " <b>" +
        pct(a.worst) +
        "</b><br>" +
        t("Losing years", "Años con pérdidas") +
        " <b>" +
        a.losses +
        " / " +
        n +
        "</b></p></div>"
      );
    })
    .join("");
  const box = $("conclusion");
  box.innerHTML =
    "<strong>" +
    t("How to read this comparison", "Cómo interpretar la comparación") +
    "</strong>";
  if (current.length === 2) {
    const [high, low] = current.slice().sort((a, b) => b.value - a.value);
    const gap = high.value - low.value;
    box.append(
      gap < 0.5
        ? t(
            "The balances were equal to the nearest dollar. ",
            "Los saldos fueron iguales al dólar más cercano. ",
          )
        : t(
            label(high.symbol) +
              " finished " +
              usd(gap) +
              " ahead of " +
              label(low.symbol) +
              ". Its worst year was " +
              high.worstYear +
              " (" +
              pct(high.worst) +
              "). ",
            label(high.symbol) +
              " terminó con " +
              usd(gap) +
              " más que " +
              label(low.symbol) +
              ". Su peor año fue " +
              high.worstYear +
              " (" +
              pct(high.worst) +
              "). ",
          ),
    );
    box.append(
      t(
        "Consider whether you could have stayed invested through the losses. A single company carries risks that a diversified fund can spread across many holdings.",
        "Considera si habrías podido mantener la inversión durante las pérdidas. Un fondo diversificado puede repartir entre muchas inversiones los riesgos propios de una empresa.",
      ),
    );
  } else
    box.append(
      t(
        "A fair comparison needs two full histories over the same years. Try KO and the S&P 500 for all five periods.",
        "Para comparar se necesitan dos series completas del mismo periodo. Prueba KO y el S&P 500 en los cinco plazos.",
      ),
    );
  plot();
}
function render() {
  document.documentElement.lang = es ? "es" : "en";
  document.title =
    t("Stock returns", "Rendimiento de acciones") + " | Marco Venegas";
  for (const [el, en] of copy) el.textContent = t(en, el.dataset.es);
  const years = t(" years", " años");
  $("dates").textContent = 2026 - n + " – 2025";
  $("windows").setAttribute(
    "aria-label",
    t("Investment period", "Plazo de inversión"),
  );
  $("region").setAttribute(
    "aria-label",
    t("Compound returns by symbol", "Rendimiento compuesto por símbolo"),
  );
  $("cursor").setAttribute(
    "aria-label",
    t("Inspect a year", "Consultar un año"),
  );
  buttons.forEach((b, i) => {
    b.textContent = windows[i] + t("Y", "A");
    b.setAttribute("aria-label", windows[i] + years);
    b.setAttribute("aria-pressed", windows[i] === n);
  });
  if (!data) return;
  const selected = ["first", "second"].map((id) =>
    data.rows.find((r) => r[0] === $(id).value),
  );
  const invalid = !$("amount").validity.valid,
    same = selected[0] === selected[1];
  $("export").disabled = invalid;
  $("results").hidden = $("issue").hidden = false;
  $("issue").hidden = !(invalid || same);
  $("results").hidden = invalid || same;
  $("issue").textContent = invalid
    ? t("Enter $1 to $10,000,000.", "Ingresa entre $1 y $10,000,000.")
    : same
      ? t("Choose two different symbols.", "Elige dos símbolos diferentes.")
      : "";
  if (!invalid && !same) panels(selected);
  else current = [];
  $("grid").innerHTML =
    "<thead><tr><th scope='col'>" +
    t("Symbol", "Símbolo") +
    "</th>" +
    windows.map((j) => "<th scope='col'>" + j + years + "</th>").join("") +
    "</tr></thead><tbody>" +
    data.rows
      .map(
        (r) =>
          '<tr class="' +
          (selected.includes(r) ? "selected" : "") +
          '"><th scope="row"><button data-symbol="' +
          r[0] +
          '">' +
          label(r[0]) +
          "<small>" +
          r[1] +
          "</small></button></th>" +
          windows
            .map((j) => {
              const a = performance(r, j, 10000, data.through);
              return (
                '<td class="' +
                (j === n ? "active" : "") +
                '">' +
                (a ? pct(a.cagr) : "—") +
                "</td>"
              );
            })
            .join("") +
          "</tr>",
      )
      .join("") +
    "</tbody>";
}
$("grid").onclick = (e) => {
  const sym = e.target.closest("button")?.dataset.symbol;
  if (!sym) return;
  if (sym === $("second").value) $("second").value = $("first").value;
  $("first").value = sym;
  render();
  $("first").focus({ preventScroll: true });
  $("compare").scrollIntoView({ block: "start" });
};
$("cursor").oninput = inspect;
$("export").onclick = () => {
  if (!data || !$("amount").validity.valid) return;
  const a = document.createElement("a");
  a.download = "returns-through-2025.csv";
  a.href = URL.createObjectURL(
    new Blob([marketCSV(data, $("amount").valueAsNumber)], {
      type: "text/csv;charset=utf-8",
    }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
document.querySelectorAll("#mvbar button").forEach(
  (b) =>
    (b.onclick = () => {
      es = b.lang === "es";
      render();
    }),
);
new ResizeObserver(plot).observe($("graph"));
render();
fetch("/stocks/returns.json")
  .then((r) => r.json())
  .then((d) => {
    data = d;
    for (const id of ["first", "second"]) {
      for (const [symbol, name] of data.rows)
        $(id).add(
          new Option(symbol === "SP500" ? name : symbol + " · " + name, symbol),
        );
      $(id).value = id === "first" ? "AAPL" : "SP500";
      $(id).onchange = render;
    }
    $("amount").oninput = render;
    render();
  })
  .catch(() => {
    $("issue").hidden = false;
    $("issue").textContent = t(
      "Could not load returns. Please reload.",
      "No se cargaron los datos. Recarga la página.",
    );
  });
