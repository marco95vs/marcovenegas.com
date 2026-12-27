const TakeHome = (() => {
  const { el, t, usd, pct, link } = Insights;
  let destination = "",
    local = "",
    custom = "",
    prior = "",
    open = false,
    sourcesOpen = false;
  function mount(d, st, gross, own, z) {
    const target = el("taxPanel");
    if (!target || !Object.hasOwn(d.states, st)) return;
    const here = d.states[st].name;
    if (prior !== z) {
      prior = z;
      local = st === "CA" ? "none" : "";
      custom = "";
      if (!destination || destination === st)
        destination = st === "TX" ? "CA" : "TX";
    }
    const cities = [
      ["", t("I’m not sure · leave out", "No lo sé · omitir")],
      ["none", t("No local wage tax", "Sin impuesto local al sueldo")],
      ["other", t("Enter an effective rate", "Indicar tasa efectiva")],
    ];
    if (st === "NY")
      cities.splice(1, 0, [
        "nyc",
        t("New York City resident", "Residente de Nueva York"),
      ]);
    if (st === "PA")
      cities.splice(1, 0, [
        "phil",
        t("Philadelphia resident", "Residente de Filadelfia"),
      ]);
    const options = (rows, v) =>
      rows
        .map(
          ([k, label]) =>
            '<option value="' +
            k +
            '" ' +
            (k === v ? "selected" : "") +
            ">" +
            label +
            "</option>",
        )
        .join("");
    const states = Object.entries(d.states)
      .filter(([k]) => k !== st)
      .map(([k, s]) => [k, s.name])
      .sort((a, b) => a[1].localeCompare(b[1]));
    target.innerHTML =
      '<div class="taxHead"><div class="mvEyebrow">' +
      t(
        "After taxes · 2026 estimate",
        "Después de impuestos · Estimación 2026",
      ) +
      "</div><h3>" +
      t("What could you take home?", "¿Cuánto te quedaría?") +
      '</h3><div id="netTotal" aria-live="polite"></div></div>' +
      '<details id="taxExtras" ' +
      (open ? "open" : "") +
      "><summary>" +
      t(
        "See taxes and compare a move",
        "Ver impuestos y comparar una mudanza",
      ) +
      "</summary>" +
      "<p>" +
      t("Starting with ", "Partimos de ") +
      usd(gross) +
      t(
        own ? " in annual pay." : " in typical annual pay.",
        own ? " de sueldo anual." : " de sueldo anual típico.",
      ) +
      " " +
      t(
        "Single employee, no dependents, standard deduction.",
        "Persona soltera, asalariada, sin dependientes, con deducción estándar.",
      ) +
      "</p>" +
      (st === "CA"
        ? ""
        : "<label>" +
          t(
            "Local income tax · confirm where you live",
            "Impuesto local · confirma tu residencia",
          ) +
          '<select id="cityTax">' +
          options(cities, local) +
          "</select></label><small>" +
          t(
            "ZIP codes can cross city limits. Check your city and work location.",
            "Un código puede abarcar más de un municipio. Verifica dónde vives y trabajas.",
          ) +
          "</small>") +
      '<label id="customBox">' +
      t(
        "Local tax as % of gross wages (0–15)",
        "Impuesto local como % del sueldo bruto (0–15)",
      ) +
      '<input id="cityPct" type="number" min="0" max="15" step="any" inputmode="decimal"></label><small id="cityError" role="alert"></small>' +
      '<div id="taxTable"></div><label>' +
      t("What if you earned the same in…", "¿Y si ganaras lo mismo en…") +
      '<select id="newState">' +
      options(states, destination) +
      '</select></label><div id="moveResult" aria-live="polite"></div>' +
      '<details id="taxRefs" ' +
      (sourcesOpen ? "open" : "") +
      "><summary>" +
      t("Assumptions and sources", "Supuestos y fuentes") +
      "</summary><p>" +
      t(
        "2026 planning estimate for a single full-year resident under 65 earning wages in the same state. Uses progressive brackets, a $16,100 federal deduction and simplified state allowances. California includes SDI and a fixed $158 personal credit without income phaseouts. Philadelphia uses equal pay in each half of the year. NYC uses the single resident schedule.",
        "Estimación 2026 para una persona soltera menor de 65 años que vive y trabaja todo el año en el mismo estado. Usa tasas progresivas, deducción federal de $16,100 y deducciones estatales simplificadas. En California incluye SDI y un crédito fijo de $158 sin reducción por nivel de ingreso. Filadelfia supone ingresos iguales en cada semestre. Nueva York usa la tabla de residentes solteros.",
      ) +
      "</p><p>" +
      t(
        "The average weights all 50 states equally, including those with no wage income tax. DC can be compared separately. The model skips most credits, income-based adjustments, other state payroll programs, benefits, retirement deductions and unconfirmed local taxes. Your actual paycheck will differ. Check local rules before moving.",
        "El promedio da el mismo peso a los 50 estados, incluso a los que no gravan salarios. DC se compara por separado. Se omiten la mayoría de los créditos, ajustes por ingresos, otros programas estatales de nómina, prestaciones, ahorro para el retiro e impuestos locales sin confirmar. Tu pago real variará. Verifica las reglas antes de mudarte.",
      ) +
      "</p><small>" +
      Object.entries(d.sources)
        .map(([key, url]) => link(url, key))
        .join(" · ") +
      " · " +
      link("/pay/tax.json", t("Rates · Dec 27, 2026", "Tasas · 27 dic 2026")) +
      "</small></details></details>";
    const pick = el("cityTax"),
      rate = el("cityPct");
    rate.value = custom;
    el("taxExtras").ontoggle = (e) => (open = e.target.open);
    el("taxRefs").ontoggle = (e) => (sourcesOpen = e.target.open);
    el("newState").onchange = (e) => {
      destination = e.target.value;
      update();
    };
    if (pick)
      pick.onchange = () => {
        local = pick.value;
        update();
      };
    rate.oninput = () => {
      custom = rate.value;
      update();
    };
    function update() {
      const m = Taxes.calculate(d, st, gross, local, rate.valueAsNumber),
        other = Taxes.stateTax(d, destination, gross),
        saved = m.income - other;
      el("customBox").hidden = local !== "other";
      el("cityError").textContent =
        local === "other" && m.city === null
          ? t(
              "Enter a rate from 0 to 15%. Local tax is excluded for now.",
              "Indica una tasa entre 0 y 15%. El impuesto local queda fuera por ahora.",
            )
          : "";
      el("netTotal").innerHTML =
        "<b>" +
        usd(m.net / 12) +
        "</b>" +
        t(" per month · ", " al mes · ") +
        usd(m.net) +
        t(" a year", " al año") +
        "<small>" +
        here +
        " · " +
        (m.city === null
          ? t(
              "Local tax unknown and excluded",
              "Impuesto local sin confirmar y excluido",
            )
          : t(
              "Includes the local tax shown below",
              "Incluye el impuesto local indicado abajo",
            )) +
        "</small>";
      const rows = [
        [t("Federal income tax", "Impuesto federal"), m.federal],
        [
          t("Social Security + Medicare", "Seguro Social + Medicare"),
          m.ss + m.medicare,
        ],
        [t("State income tax", "Impuesto estatal") + " · " + st, m.income],
        ...(st === "CA" ? [["California SDI", m.disability]] : []),
        [t("City / local tax", "Impuesto local"), m.city],
      ];
      el("taxTable").innerHTML =
        "<table><thead><tr><th>" +
        t("Tax", "Impuesto") +
        "</th><th>" +
        t("Monthly", "Al mes") +
        "</th><th>" +
        t("Annual", "Al año") +
        "</th></tr></thead><tbody>" +
        rows
          .map(
            ([label, x]) =>
              "<tr><td>" +
              label +
              "</td><td>" +
              (x === null ? "—" : usd(x / 12)) +
              "</td><td>" +
              (x === null ? "—" : usd(x)) +
              "</td></tr>",
          )
          .join("") +
        "</tbody></table><p>" +
        t("State income tax at this pay", "Impuesto estatal para este sueldo") +
        " · " +
        st +
        " <b>" +
        usd(m.income) +
        "</b> (" +
        pct(gross ? (100 * m.income) / gross : 0, 1) +
        ") " +
        t(
          "vs. the 50-state average of ",
          "frente al promedio de los 50 estados de ",
        ) +
        "<b>" +
        usd(m.average) +
        "</b> (" +
        pct(gross ? (100 * m.average) / gross : 0, 1) +
        ").</p>";
      el("moveResult").innerHTML =
        "<p>" +
        d.states[destination].name +
        " · " +
        usd(other) +
        t(" per year in state income tax.", " anuales de impuesto estatal.") +
        " <b>" +
        (Math.abs(saved) < 0.5
          ? t("No change.", "Sin cambio.")
          : usd(Math.abs(saved) / 12) +
            (saved > 0
              ? t(" less per month", " menos al mes")
              : t(" more per month", " más al mes")) +
            " (" +
            usd(Math.abs(saved)) +
            t(" a year).", " al año).")) +
        "</b></p><small>" +
        t(
          "This compares state income tax only. Compare rent, commuting and local taxes before counting any savings.",
          "Solo se compara el impuesto estatal sobre el sueldo. Revisa la renta, el traslado y los impuestos locales antes de contar con ese ahorro.",
        ) +
        "</small>";
    }
    update();
  }
  return { mount };
})();
