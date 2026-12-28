const Pay = (() => {
  const { el, t, usd, pct, table, link } = Insights;
  const full = !!el("payTitle"),
    es = () => document.documentElement.lang === "es";
  let data,
    idx,
    power,
    active = "92101",
    budget = null,
    choice = "",
    catalog,
    taxes,
    shown = null;
  const degrees = [
    ["No high school diploma", "Sin preparatoria"],
    ["High school", "Preparatoria"],
    ["Some college", "Universidad incompleta"],
    ["Associate degree", "Título asociado"],
    ["Bachelor’s degree", "Licenciatura"],
    ["Master’s degree", "Maestría"],
    ["Professional degree", "Título profesional"],
    ["Doctorate", "Doctorado"],
  ];
  const picker = el("jobPicker");
  picker.innerHTML =
    '<label><span id="profLabel"></span><select id="profession" disabled></select></label><label><span id="specLabel"></span><select id="specialty" disabled></select></label><small id="jobHelp"></small><input id="job" type="hidden">';
  const prof = el("profession"),
    spec = el("specialty");
  function validate() {
    return !!catalog;
  }
  function loadSpecialty(index = 0) {
    const family = catalog[prof.value],
      opts = family?.options || [];
    spec.replaceChildren(
      ...opts.map(
        (a, i) =>
          new Option(
            opts.length === 1
              ? t("All specialties", "Todas las especialidades")
              : a[1 + Number(es())],
            String(i),
          ),
      ),
    );
    spec.disabled = opts.length <= 1;
    if (!opts.length)
      spec.add(
        new Option(
          t("Choose a profession first", "Elige primero una profesión"),
          "",
        ),
      );
    else spec.selectedIndex = opts[index] ? +index : 0;
    choice = opts[spec.selectedIndex]?.[0] || "";
    el("job").value = choice;
    el("jobHelp").textContent = !family
      ? t(
          "Skip both for living costs only.",
          "Omite ambos para ver solo los gastos.",
        )
      : opts.length === 1
        ? t(
            "One wage group is available for this profession.",
            "Hay un grupo salarial para esta profesión.",
          )
        : t(
            "Choose the closest match. Some specialties share a wage range.",
            "Elige la opción más cercana. Algunas especialidades comparten un rango salarial.",
          );
  }
  function selection() {
    return { job: choice, profession: prof.value, specialty: spec.value };
  }
  prof.onchange = () => {
    loadSpecialty();
    if (full) render();
  };
  spec.onchange = () => {
    choice = catalog[prof.value].options[spec.selectedIndex][0];
    el("job").value = choice;
    if (full) render();
  };
  function labels() {
    const prior = prof.value,
      idx = spec.value;
    el("profLabel").textContent = t("Profession", "Profesión");
    el("specLabel").textContent = t("Specialty", "Especialidad");
    const rows = Object.entries(catalog)
      .map(([k, v]) => [k, v.names[+es()]])
      .sort((a, b) => a[1].localeCompare(b[1], es() ? "es" : "en"));
    prof.replaceChildren(...rows.map(([k, v]) => new Option(v, k)));
    if (!full)
      prof.add(
        new Option(
          t("Choose a profession (optional)", "Elige tu profesión (opcional)"),
          "",
        ),
        0,
      );
    prof.value = prior || (full ? "analyst" : "");
    prof.disabled = false;
    loadSpecialty(idx);
    if (!full) return;
    const degree = el("degree"),
      before = degree.value || "";
    degree.replaceChildren(
      new Option(t("Skip this comparison", "Omitir esta comparación"), ""),
    );
    degrees.forEach((v, i) => degree.add(new Option(v[+es()], String(i))));
    degree.value = before;
    for (const [key, en, sp] of [
      [
        "payTitle",
        "What does this job usually pay?",
        "¿Cuánto se gana en este trabajo?",
      ],
      [
        "payIntro",
        "Pick the job closest to what you do. Add your annual pay before taxes to see how you compare.",
        "Elige la ocupación que más se parezca a la tuya. Agrega tu sueldo anual antes de impuestos para compararlo.",
      ],
      ["payInputs", "Your job and location", "Tu trabajo y ubicación"],
      [
        "zipTitle",
        "US ZIP code · 3 or 5 digits",
        "Código postal de EE. UU. · 3 o 5 dígitos",
      ],
      [
        "salaryTitle",
        "Annual pay before taxes ($, optional)",
        "Sueldo anual antes de impuestos ($, opcional)",
      ],

      ["degreeTitle", "Education (optional)", "Escolaridad (opcional)"],
      [
        "privacy",
        "Shared links include just your ZIP, profession and specialty.",
        "Solo se comparten el código postal, la profesión y la especialidad.",
      ],
      ["printPay", "Print or save as PDF", "Imprimir o guardar en PDF"],
    ])
      el(key).textContent = t(en, sp);
    document.title = el("payTitle").textContent;
  }
  function render() {
    if (!data) return;
    const z = full ? el("zip").value.trim() : active,
      place = Driving.prices(z, idx, power);
    const pick = full
      ? selection()
      : shown || { job: "13-1111", profession: "analyst", specialty: "0" };
    const code = pick.job,
      specialty = catalog[pick.profession]?.options[pick.specialty];
    const out = el("payResult"),
      status = el("salaryStatus");
    const valid =
      place && (!full || (el("salary").validity.valid && data.jobs[code]));
    out.hidden = !valid;
    if (full) {
      el("printPay").disabled = !valid;
      el("zip").setAttribute("aria-invalid", String(!place));
    }
    status.textContent = !place
      ? t(
          "Enter a valid US ZIP, like 92101.",
          "Escribe un código postal válido de EE. UU., como 92101.",
        )
      : full && !el("salary").validity.valid
        ? t(
            "Enter annual pay between $0 and $10,000,000.",
            "Escribe un sueldo anual entre $0 y $10,000,000.",
          )
        : "";
    if (!valid) return;
    const lang = es() ? "?lang=es" : "";
    const route =
      "&job=" +
      code +
      "&profession=" +
      pick.profession +
      "&specialty=" +
      pick.specialty;
    const start = "/pay/" + lang + "#s?zip=" + z;
    if (!code) {
      const linkToPay = document.querySelector('.mvpaths a[href^="/pay/"]');
      if (linkToPay) linkToPay.href = start;
      out.innerHTML =
        '<a href="#welcome" class="mvchip">' +
        t(
          "Add a job to compare pay",
          "Agrega tu ocupación para comparar sueldos",
        ) +
        "</a>";
      return;
    }
    const j = data.jobs[code],
      w = Metrics.wages(j, place),
      [p10, p25, mid, p75, p90] = w.values,
      level =
        w.level === "US"
          ? t(
              "US wages · local figures unavailable",
              "EE. UU. · sin cifras locales",
            )
          : w.values === w.state
            ? w.level + t(" · statewide", " · todo el estado")
            : w.level + t(" · metro area", " · zona metropolitana");
    const source = data.source
      .replace("{soc}", code)
      .replace("{state}", w.state ? place.state : "CA");
    const pay =
      full && el("salary").value !== "" ? el("salary").valueAsNumber : null;
    let html =
      '<div class="mvEyebrow">' +
      level +
      " · " +
      t("May 2025", "Mayo de 2025") +
      "</div><h2>" +
      (specialty &&
      specialty[1] !== j.names[0] &&
      !["analyst", "nurse"].includes(pick.profession)
        ? catalog[pick.profession].names[+es()] + " · "
        : "") +
      (specialty?.[1 + Number(es())] || j.names[+es()]) +
      "</h2>";
    if (specialty && specialty[1] !== j.names[0]) {
      html +=
        "<p class=benchmark>" +
        t("Pay benchmark · ", "Referencia salarial · ") +
        "<b>" +
        j.names[+es()] +
        "</b>. " +
        t(
          "BLS reports this broader group. There’s no separate estimate here for this specialty.",
          "El BLS publica este grupo más amplio. Aquí no hay una estimación exclusiva para la especialidad.",
        ) +
        "</p>";
    }
    if (pay !== null) {
      const gap = pay - mid;
      html +=
        '<p class="mvResult">' +
        usd(pay) +
        (Math.abs(gap) < 0.5
          ? t(" matches the median.", " coincide con la mediana.")
          : t(" is ", " está ") +
            "<b>" +
            usd(Math.abs(gap)) +
            "</b>" +
            (gap > 0
              ? t(" above the median.", " por encima de la mediana.")
              : t(" below the median.", " por debajo de la mediana."))) +
        "</p>";
    }
    html +=
      '<p class="mvResult">' +
      t("Typical annual pay is ", "El sueldo anual típico es de ") +
      "<b>" +
      usd(mid) +
      "</b>" +
      t(" before taxes, about ", " antes de impuestos, unos ") +
      "<b>" +
      usd(mid / 12) +
      "</b>" +
      t(" a month.", " al mes.") +
      "</p>";
    html +=
      "<p>" +
      t(
        "Half of workers earn between ",
        "La mitad de quienes trabajan en esta ocupación gana entre ",
      ) +
      usd(p25) +
      t(" and ", " y ") +
      usd(p75) +
      t(
        " per year. The median is the midpoint of all reported wages.",
        " al año. La mediana es el punto medio de los salarios reportados.",
      ) +
      "</p>";
    if (full) {
      const gross = pay ?? mid;
      const biweekly = gross / 26;
      html +=
        '<p class="mvTake">' +
        t(
          `With 26 paychecks a year, ${pay === null ? "the median salary" : "your salary"} works out to about ${usd(biweekly)} every two weeks before taxes.`,
          `Con 26 pagos al año, ${pay === null ? "el sueldo mediano" : "tu sueldo"} equivale a unos ${usd(biweekly)} cada dos semanas antes de impuestos.`,
        ) +
        "</p>";
    }
    html += '<section id="taxPanel"></section>';
    if (!full && budget !== null) {
      const percent = (1200 * budget) / mid;
      html +=
        '<div class="burden"><div><strong>' +
        pct(percent, 1) +
        "</strong> " +
        t(
          "of typical monthly pay goes to rent and commuting energy",
          "del sueldo mensual típico se destina a renta y energía para traslados",
        ) +
        '</div><div class="budgetBar"><i style="width:' +
        Math.min(100, percent) +
        '%"></i></div><small>' +
        t(
          "This leaves out taxes, food, car payments and other bills.",
          "Faltan impuestos, comida, pagos del auto y otros gastos.",
        ) +
        "</small></div>";
    }
    html +=
      "<p>" +
      t("US median", "Mediana de EE. UU.") +
      " · " +
      usd(w.us[2]) +
      (w.state
        ? " &nbsp; / &nbsp; " + place.state + " · " + usd(w.state[2])
        : "") +
      "</p>";
    if (full) {
      const areas = [[level, w.values]];
      if (w.state && w.values !== w.state) areas.push([place.name, w.state]);
      if (w.values !== w.us) areas.push([t("United States", "EE. UU."), w.us]);
      if (el("degree").value !== "")
        html +=
          "<p>" +
          el("degree").selectedOptions[0].textContent +
          " · " +
          usd(data.education[+el("degree").value]) +
          t(
            " a week, US median for full-time workers age 25+ across all jobs. This comparison is independent of job and age.",
            " por semana, mediana nacional de trabajadores de tiempo completo de 25 años o más en todas las ocupaciones. Esta referencia es independiente de la edad y la ocupación.",
          ) +
          " " +
          link(data.educationSource, "BLS 2025") +
          "</p>";
      html +=
        '<details class="payMore"><summary>' +
        t(
          "See the full pay range and how to read it",
          "Ver el rango completo y cómo interpretarlo",
        ) +
        "</summary><p>" +
        t(
          "P10 means 10% of workers earn less. P50 is the median. Scroll sideways for higher percentiles.",
          "P10 significa que el 10% gana menos. P50 es la mediana. Desliza la tabla para ver los percentiles más altos.",
        ) +
        "</p>" +
        table(
          [t("Area", "Zona"), "P10", "P25", "P50", "P75", "P90"],
          areas.map(([name, v]) => [name, ...v.map((x) => usd(x))]),
        ) +
        "<p>" +
        t(
          "We use the metro area linked to your ZIP when available, then state or national wages. The education series excludes October 2025.",
          "Usamos la zona metropolitana asociada con tu código postal si hay datos. En su defecto usamos el estado o el país. La serie educativa excluye octubre de 2025.",
        ) +
        "</p></details><p>" +
        t(
          "Comparing an offer? Check hours, experience and benefits too. These figures exclude overtime and shift premiums.",
          "¿Estás evaluando una oferta? Considera también el horario, la experiencia y las prestaciones. Estas cifras excluyen horas extra y primas por turno.",
        ) +
        (code === "29-1141"
          ? t(
              " The RN figure combines specialties.",
              " Los datos de RN agrupan varias especialidades.",
            )
          : "") +
        "</p>";
    } else
      html +=
        '<a class="mvchip" href="' +
        start +
        route +
        '">' +
        t("Compare my salary →", "Comparar mi sueldo →") +
        "</a> ";
    html +=
      '<a class="mvchip" href="/housing/' +
      lang +
      "#s?zip=" +
      z +
      "&grossPay=" +
      mid +
      '">' +
      t(
        "Compare housing on the median pay",
        "Comparar vivienda con la mediana",
      ) +
      "</a><small>" +
      link(source, "BLS / O*NET · " + code) +
      " · " +
      t("Occupation group", "Categoría oficial") +
      " · " +
      j.sourceTitle +
      "</small>";
    out.innerHTML = html;
    TakeHome.mount(taxes, place.state, pay ?? mid, pay !== null, z);
    const nav = document.querySelector('.mvpaths a[href^="/pay/"]');
    if (!full && nav) nav.href = start + route;
  }
  async function start() {
    const [d, z, c, jobs, taxData] = await Promise.all(
      [
        "/pay/wages.json",
        "/commute/zips.json",
        "/commute/data.json",
        "/pay/catalog.json",
        "/pay/tax.json",
      ].map((p) => fetch(p).then((r) => r.json())),
    );
    data = d;
    catalog = jobs;
    taxes = taxData;
    idx = Driving.unpack(z.ranges);
    power = c;
    if (full) {
      document.documentElement.lang =
        new URLSearchParams(location.search).get("lang") === "es" ? "es" : "en";
      document
        .querySelectorAll("#mvbar button")
        .forEach(
          (b) => (b.onclick = () => (document.documentElement.lang = b.lang)),
        );
      el("printPay").onclick = () => window.print();
      Insights.dollars(["salary"]);
      ["zip", "salary", "degree"].forEach((k) =>
        el(k).addEventListener("input", render),
      );
      MV.restore(["zip"]);
      MV.share("payResult", () =>
        el("payResult").hidden
          ? null
          : { zip: el("zip").value, ...selection() },
      );
    }
    labels();
    const saved = MV.saved.get("job"),
      family = MV.saved.get("profession"),
      id = MV.saved.get("specialty");
    if (saved && Object.hasOwn(data.jobs, saved)) {
      const validKey =
        Object.hasOwn(catalog, family) &&
        /^\d{1,2}$/.test(id) &&
        catalog[family].options[id]?.[0] === saved;
      prof.value = validKey ? family : saved;
      loadSpecialty(validKey ? id : 0);
    }
    new MutationObserver(() => {
      labels();
      render();
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["lang"],
    });
    render();
  }
  const ready = start().catch(() => {
    el("salaryStatus").textContent = t(
      "Could not load wages. Please refresh.",
      "No se cargaron los salarios. Vuelve a cargar.",
    );
  });
  return {
    ready,
    validate,
    share: () =>
      shown || { job: "13-1111", profession: "analyst", specialty: "0" },
    choose(z, cost, sample, submit) {
      active = z;
      budget = cost;

      if (submit) {
        shown = selection();
      }
      render();
    },
  };
})();
