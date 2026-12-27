const Insights = (() => {
  const el = (id) => document.getElementById(id),
    t = MV.tr,
    page = location.pathname.split("/")[1];
  const num = (v, d = 0) =>
    Number(v).toLocaleString("en-US", {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    });
  const usd = (v, d = 0) =>
      (v < 0 && Math.abs(v) >= 0.5 / 10 ** d ? "−" : "") +
      "$" +
      num(Math.abs(v), d),
    pct = (v, d = 2) => num(v, d) + "%";
  const tiles = (rows) =>
    '<div class="mvTiles">' +
    rows
      .map(
        ([s, n, sub]) =>
          "<div>" +
          s +
          "<b>" +
          n +
          "</b>" +
          (sub ? "<small>" + sub + "</small>" : "") +
          "</div>",
      )
      .join("") +
    "</div>";
  const table = (head, rows) =>
    '<div class="mvScroll" tabindex="0" role="region" aria-label="' +
    head[0] +
    '"><table><thead><tr>' +
    head.map((v) => '<th scope="col">' + v + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (row) =>
          "<tr>" + row.map((v) => "<td>" + v + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</tbody></table></div>";
  const link = (url, text) =>
    '<a href="' +
    url +
    '" rel="noopener noreferrer" target="_blank">' +
    text +
    " ↗</a>";
  // Keep a native numeric control for range, required, step and calculator events.
  // Its visible twin handles grouping while typing and keeps the caret in place.
  function dollars(ids) {
    for (const key of ids) {
      const raw = el(key);
      if (!raw) continue;
      if (raw.view) {
        raw.syncView();
        continue;
      }
      const view = document.createElement("input");
      view.type = "text";
      view.id = "usd-" + key;
      view.autocomplete = "off";
      view.inputMode = "decimal";
      view.className = "mvCurrency";
      view.spellcheck = false;
      for (const a of [
        "aria-label",
        "aria-describedby",
        "aria-labelledby",
        "placeholder",
      ])
        if (raw.hasAttribute(a)) view.setAttribute(a, raw.getAttribute(a));
      raw.before(view);
      raw.view = view;
      const label =
        document.querySelector('label[for="' + key + '"]') ||
        raw.closest("label");
      if (label) label.htmlFor = view.id;
      raw.tabIndex = -1;
      raw.style.setProperty("display", "none", "important");
      raw.setAttribute("aria-hidden", "true");
      const fmt = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      const group = (v) => {
        let [a, b] = v.split(".");
        return fmt(a) + (b === undefined ? "" : "." + b);
      };
      raw.syncView = () => {
        if (document.activeElement !== view) view.value = group(raw.value);
        view.setAttribute("aria-invalid", String(!raw.validity.valid));
      };
      view.addEventListener("input", (event) => {
        event.stopPropagation();
        const value = view.value.replaceAll(",", "").trim().replace(/^\$/, "");
        const len = view.value
          .slice(0, view.selectionStart)
          .replace(/[$,\s]/g, "").length;
        if (/^-?\d*\.?\d*$/.test(value)) {
          view.value = group(value);
          let pos = 0,
            count = 0;
          while (count < len && pos < view.value.length)
            if (view.value[pos++] !== ",") count++;
          view.setSelectionRange(pos, pos);
          raw.value = value.replace(/\.$/, "");
        } else raw.value = "";
        raw.dispatchEvent(new Event("input", { bubbles: true }));
        raw.syncView();
      });
      view.onblur = () => {
        if (raw.value !== "") view.value = group(raw.value);
      };
      raw.syncView();
    }
  }
  function controls(id, title, items, redraw) {
    const box = el(id);
    if (!box.dataset.ready) {
      box.innerHTML =
        '<h2></h2><div class="mvFields">' +
        items
          .map(
            ([k, en, es, v, min = 0, max = 1e8]) =>
              '<label><span id="x-' +
              k +
              '"></span><input required type="number" id="' +
              k +
              '" min="' +
              min +
              '" max="' +
              max +
              '" step="any" value="' +
              v +
              '"></label>',
          )
          .join("") +
        '</div><div id="' +
        id +
        'Out"></div>';
      box.dataset.ready = "1";
      const ids = items.map((x) => x[0]);
      MV.restore(ids);
      dollars(ids);
      box.addEventListener("input", redraw);
    }
    box.querySelector("h2").textContent = title;
    for (const [k, a, b] of items) el("x-" + k).textContent = t(a, b);
    let out = el(id + "Out");
    if (items.some(([k]) => !el(k).validity.valid)) {
      out.innerHTML =
        '<p class="warn">' +
        t(
          "Enter valid dollar amounts. Income and credit limit must be positive.",
          "Revisa los montos. El ingreso y el límite de crédito deben ser positivos.",
        ) +
        "</p>";
      return null;
    }
    return items.map(([k]) => el(k).valueAsNumber);
  }
  const sourceList = {
    home: [
      ["https://www.bls.gov/oes/2025/may/oes_tec.htm", "BLS OEWS · 05/2025"],
      ["/housing/", "HUD FY 2027 · Redfin 11/2026"],
      ["/commute/", "AAA · EIA · 2026"],
      ["/stocks/", "S&P 500 · 1926–2025"],
      ["/research/", "Experian · 2026 Q2"],
    ],
    housing: [
      ["https://www.freddiemac.com/pmms", "Freddie Mac · 2026-12-24"],
      ["https://zipappreciation.com/zip/921", "FHFA HPI · 2016 Q2 → 2026 Q2"],
      ["/housing/paired.csv", "ZIP · CSV"],
    ],
    commute: [
      [
        "https://gasprices.aaa.com/state-gas-price-averages/",
        "AAA · 2026-12-26",
      ],
      [
        "https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_6_a",
        "EIA · 10/2026",
      ],
      ["https://www.fueleconomy.gov/feg/download.shtml", "EPA · 2020–2026"],
    ],
    loans: [
      [
        "https://fred.stlouisfed.org/series/RIFLPBCIANM60NM",
        "Federal Reserve · 08/2026",
      ],
      ["/model.js", "JavaScript"],
    ],
    research: [
      [
        "https://www.consumerfinance.gov/ask-cfpb/what-is-a-grace-period-for-a-credit-card-en-47/",
        "CFPB · Grace period",
      ],
      [
        "https://www.experian.com/blogs/ask-experian/average-car-loan-interest-rates-by-credit-score/",
        "Experian · 2026 Q2",
      ],
      [
        "https://www.consumerfinance.gov/ask-cfpb/how-do-i-get-and-keep-a-good-credit-score-en-318/",
        "CFPB",
      ],
      [
        "https://www.federalreserve.gov/publications/2026-economic-well-being-of-us-households-in-2025-credit.htm",
        "Federal Reserve · 2025",
      ],
    ],
    stocks: [
      ["https://fred.stlouisfed.org/series/CPIAUCNS", "BLS CPI-U · 1925–2025"],
      ["/stocks/returns.json", "USD · 1926–2025"],
    ],
    lab: [
      ["/lab/model.js", "JavaScript"],
      ["/sql/decision_cases.sql", "SQL"],
      ["/housing/", "HUD FY 2027 · Redfin 11/2026"],
    ],
    pay: [
      ["https://www.bls.gov/oes/2025/may/oes_tec.htm", "BLS OEWS · 05/2025"],
      ["/pay/tax.json", "2026 · IRS / FTB / Tax Foundation"],
      [
        "https://www.bls.gov/emp/tables/unemployment-earnings-education.htm",
        "BLS · 2025",
      ],
      ["/pay/wages.json", "JSON"],
    ],
  };
  document.addEventListener("DOMContentLoaded", async () => {
    const key = page || "home",
      items = sourceList[key];
    if (!items) return;
    const box = document.createElement("section");
    box.className = "mvBox";
    box.id = "evidence";
    const notes = document.querySelector("main .caseNotes");
    if (notes) notes.after(box);
    else document.querySelector("main").append(box);
    let example;
    function draw() {
      box.innerHTML =
        '<div class="mvEyebrow">' +
        t(
          "Methods & sources · Checked Dec 26, 2026",
          "Métodos y fuentes · Revisión del 26 dic 2026",
        ) +
        "</div><h3>" +
        t("Check the numbers", "Verifica las cifras") +
        "</h3><p>" +
        items
          .map(([url, name]) =>
            link(
              url +
                (url.startsWith("/") && url.endsWith("/")
                  ? t("", "?lang=es")
                  : ""),
              name,
            ),
          )
          .join(" · ") +
        "</p><p>" +
        t(
          "Ranges show alternative assumptions unless labeled as observed data. Editable examples are illustrative.",
          "Los rangos muestran supuestos alternativos salvo que se indiquen datos observados. Los ejemplos son ilustrativos.",
        ) +
        "</p>" +
        (["housing", "pay", "home", "commute"].includes(key)
          ? "<p>" +
            t(
              "ZIP codes stay as text to preserve leading zeros. Duplicate keys are checked and missing values stay separate from zero. The report labels broader geography when a local figure is unavailable.",
              "Los códigos postales conservan los ceros iniciales. Se revisan los duplicados y se distinguen los datos faltantes de los ceros. Si falta una cifra local, se indica la zona usada.",
            ) +
            "</p>"
          : "") +
        (example
          ? "<details><summary>" +
            t(
              "SQL and result · fixed example",
              "SQL y resultado · ejemplo fijo",
            ) +
            '</summary><div class="mvCode"><pre></pre><div><b>' +
            example.title[+(document.documentElement.lang === "es")] +
            '</b><p id="sqlNumber"></p><small>' +
            t(
              "Reproduced with SQLite. Changing inputs above does not alter this example.",
              "Calculado con SQLite. El ejemplo es independiente de tus datos.",
            ) +
            "</small></div></div></details>"
          : "") +
        "<small>" +
        link(
          t("/sql/", "/sql/?lang=es") + "#" + key,
          t("Explore 18 SQL examples", "Ver 18 ejemplos de SQL"),
        ) +
        ' · <a href="/portfolio-source.zip">' +
        t("Download code, data & tests", "Descarga código, datos y pruebas") +
        "</a></small>";
      if (example) {
        box.querySelector("pre").textContent = example.query;
        el("sqlNumber").textContent = example.output;
      }
    }
    draw();
    new MutationObserver(draw).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["lang"],
    });
    try {
      example = (await (await fetch("/sql/examples.json")).json())[key];
      draw();
    } catch {}
  });
  return { t, el, usd, num, pct, tiles, table, link, dollars, controls };
})();
