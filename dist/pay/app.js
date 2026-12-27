const Pay = (() => {
  const { el, t, usd, pct, tiles, table, link } = Insights;
  const full = !!el("payTitle"),
    zipId = full ? "zip" : "areaCode";
  let data,
    idx,
    power,
    active = "92101",
    budget = null;
  const es = () => document.documentElement.lang === "es";
  const degrees = [
    ["No diploma", "Sin diploma"],
    ["High school", "Preparatoria"],
    ["Some college", "Universidad incompleta"],
    ["Associate", "Título asociado"],
    ["Bachelor’s", "Licenciatura"],
    ["Master’s", "Maestría"],
    ["Professional", "Título profesional"],
    ["Doctorate", "Doctorado"],
  ];
  function labels() {
    const job = el("job"),
      old = job.value || "13-1111";
    job.replaceChildren();
    Object.entries(data.jobs)
      .sort((a, b) => a[1].names[+es()].localeCompare(b[1].names[+es()]))
      .forEach(([k, j]) => job.add(new Option(j.names[+es()], k)));
    job.value = old;
    el("jobTitle").textContent = t("Profession", "Profesión");
    el("ageTitle").textContent = t("Age (optional)", "Edad (opcional)");
    if (!full) return;
    const degree = el("degree"),
      before = degree.value || "4";
    degree.replaceChildren();
    degrees.forEach((d, i) => degree.add(new Option(d[+es()], i)));
    degree.value = before;
    for (const [key, en, sp] of [
      ["payTitle", "How does your pay compare?", "¿Cómo se compara tu sueldo?"],
      [
        "payIntro",
        "Choose the closest job duties. Compare annual wages with the middle half of workers in the selected market.",
        "Elige la ocupación con funciones más parecidas. Compara el salario anual con el 50 % central del mercado.",
      ],
      ["payInputs", "Your comparison", "Tu comparación"],
      ["zipTitle", "US ZIP · 3 or 5 digits", "ZIP de EE. UU. · 3 o 5 dígitos"],
      [
        "salaryTitle",
        "Annual pay · USD (example)",
        "Sueldo anual · USD (ejemplo)",
      ],
      ["degreeTitle", "Education", "Escolaridad"],
      [
        "privacy",
        "Age, pay and education stay on this page and are excluded from the link.",
        "Edad, sueldo y escolaridad quedan fuera del enlace.",
      ],
      ["printPay", "Print report / PDF", "Imprimir informe / PDF"],
    ])
      el(key).textContent = t(en, sp);
    document.title = el("payTitle").textContent + " | Marco Venegas";
  }
  function render() {
    if (!data) return;
    const z = full ? el(zipId).value.trim() : active,
      place = Driving.prices(z, idx, power),
      code = el("job").value,
      j = data.jobs[code];
    const out = el("payResult"),
      status = el("salaryStatus");
    const ok =
      place &&
      j &&
      el("age").validity.valid &&
      (!full || el("salary").validity.valid);
    out.hidden = !ok;
    status.textContent = ok
      ? ""
      : !place
        ? t(
            "Use a listed US ZIP or a single-state prefix. Try 92101.",
            "Usa un ZIP de EE. UU. o un prefijo de un solo estado. Prueba 92101.",
          )
        : !el("age").validity.valid
          ? t(
              "Use a whole age from 16 to 100, or leave it blank.",
              "Usa una edad entera de 16 a 100 o deja el campo vacío.",
            )
          : t(
              "Enter a salary of $0 to $10,000,000.",
              "Ingresa un salario de $0 a $10,000,000.",
            );
    if (!ok) return;
    const w = Metrics.wages(j, place),
      [p10, p25, mid, p75, p90] = w.values,
      level =
        w.level === "US" ? t("US fallback", "Referencia nacional") : w.level;
    const age = el("age").valueAsNumber,
      cohort = data.age.filter(([v]) => v <= age).at(-1);
    const ageText = cohort
      ? t("US weekly median, ages ", "Mediana semanal de EE. UU., edades ") +
        cohort[0] +
        (cohort[0] === 65
          ? "+"
          : "–" + (data.age[data.age.indexOf(cohort) + 1][0] - 1)) +
        " · " +
        usd(cohort[1]) +
        " (2026 Q3)"
      : "";
    const related =
      "/pay/" + (es() ? "?lang=es" : "") + "#s?zip=" + z + "&job=" + code;
    const source = data.source
      .replace("{soc}", code)
      .replace("{state}", w.state ? place.state : "CA");
    let html =
      '<div class="mvEyebrow">' +
      level +
      " · " +
      t("May 2025", "Mayo de 2025") +
      "</div><h2>" +
      j.names[+es()] +
      "</h2>";
    if (full && el("salary").value !== "") {
      const pay = el("salary").valueAsNumber,
        gap = pay - mid;
      html +=
        '<p class="mvResult">' +
        usd(pay) +
        (gap === 0
          ? t(" equals the market median.", " es la mediana del mercado.")
          : t(" is ", " está ") +
            usd(Math.abs(gap)) +
            (gap > 0
              ? t(" above", " por encima de")
              : t(" below", " por debajo de")) +
            t(" the annual median.", " la mediana anual.")) +
        " " +
        t("The middle half earns ", "El 50 % central gana ") +
        usd(p25) +
        " – " +
        usd(p75) +
        ".</p>";
    } else
      html +=
        '<p class="mvResult">' +
        t("Half earn more than ", "La mitad gana más de ") +
        usd(mid) +
        t(" per year in this market.", " al año en este mercado.") +
        "</p>";
    html += tiles([
      [t("25th percentile", "Percentil 25"), usd(p25)],
      [t("Median", "Mediana"), usd(mid)],
      [t("75th percentile", "Percentil 75"), usd(p75)],
    ]);
    if (full) {
      const areas = [[level, w.values]];
      if (w.state && w.values !== w.state) areas.push([place.name, w.state]);
      if (w.values !== w.us) areas.push([t("United States", "EE. UU."), w.us]);
      html += table(
        [t("Market", "Mercado"), "P10", "P25", "P50", "P75", "P90"],
        areas.map(([n, v]) => [n, ...v.map((x) => usd(x))]),
      );
      html +=
        "<p>" +
        t(
          "A ZIP selects a nearby metro proxy by principal city, then a state, then the US when needed. No exact ZIP wage is inferred.",
          "El ZIP elige una zona metropolitana aproximada por ciudad principal, después el estado y finalmente el país. No se infiere un sueldo por ZIP.",
        ) +
        "</p>";
      html +=
        "<h3>" +
        t(
          "Separate national benchmarks",
          "Referencias nacionales independientes",
        ) +
        "</h3><p>" +
        [
          ageText,
          t("US weekly median, ", "Mediana semanal de EE. UU., ") +
            el("degree").selectedOptions[0].textContent +
            " · " +
            usd(data.education[+el("degree").value]) +
            t(" (age 25+, 2025)", " (25 años o más, 2025)"),
        ]
          .filter(Boolean)
          .join("<br>") +
        "</p>";
      html +=
        "<p>" +
        t(
          "These full-time weekly medians cover all occupations. Age and education never change the job estimate. The education series excludes October 2025.",
          "Estas medianas semanales de tiempo completo cubren todas las profesiones. La edad y la escolaridad no ajustan el sueldo. La serie educativa excluye octubre de 2025.",
        ) +
        "</p><p>" +
        t(
          "Use the range to evaluate an offer. Check responsibilities, seniority, benefits and shift pay separately. RN data combine specialties. Gross regular wages can include incentives and exclude overtime and shift premiums.",
          "Usa el rango para evaluar una oferta. Revisa funciones, experiencia, prestaciones y turnos por separado. Los datos de RN agrupan especialidades. El sueldo bruto regular puede incluir incentivos y excluye horas extra y primas por turno.",
        ) +
        "</p>";
    } else {
      if (budget !== null)
        html +=
          '<p class="mvResult">' +
          t(
            "Rent and commuting energy use about ",
            "La renta y la energía de transporte representan cerca del ",
          ) +
          "<b>" +
          pct((1200 * budget) / mid, 1) +
          "</b>" +
          t(
            " of one gross median paycheck on a monthly basis. At the 25th and 75th pay percentiles, the shares are ",
            " de un sueldo bruto mensual mediano. En los percentiles 25 y 75, las proporciones son ",
          ) +
          pct((1200 * budget) / p25, 1) +
          t(" and ", " y ") +
          pct((1200 * budget) / p75, 1) +
          '.</p><a class="mvchip" href="/housing/' +
          (es() ? "?lang=es" : "") +
          "#s?zip=" +
          z +
          "&grossPay=" +
          mid +
          '">' +
          t(
            "Test housing at this pay →",
            "Simular vivienda con este sueldo →",
          ) +
          "</a> ";
      html +=
        "<p>" +
        t("US median", "Mediana nacional") +
        " · " +
        usd(w.us[2]) +
        (w.state
          ? " &nbsp; / &nbsp; " + place.state + " · " + usd(w.state[2])
          : "") +
        (ageText ? "<br>" + ageText : "") +
        '</p><a class="mvchip" href="' +
        related +
        '">' +
        t("Compare a salary →", "Comparar un sueldo →") +
        "</a> ";
    }
    html +=
      "<small>" +
      link(source, "BLS / O*NET · SOC " + code) +
      " · " +
      t(
        "Annual wages in USD. The wage source reports percentiles. Age is separate.",
        "Salarios en USD al año. La fuente indica percentiles. La edad se compara por separado.",
      ) +
      "</small>";
    out.innerHTML = html;
  }
  async function start() {
    try {
      const [d, z, c] = await Promise.all(
        ["/pay/wages.json", "/commute/zips.json", "/commute/data.json"].map(
          (p) => fetch(p).then((r) => r.json()),
        ),
      );
      data = d;
      idx = Driving.unpack(z.ranges);
      power = c;
      if (full) {
        let esp = new URLSearchParams(location.search).get("lang") === "es";
        document.documentElement.lang = esp ? "es" : "en";
        document.querySelectorAll("#mvbar button").forEach(
          (b) =>
            (b.onclick = () => {
              document.documentElement.lang = b.lang;
            }),
        );
        el("printPay").onclick = () => window.print();
        Insights.dollars(["salary"]);
        ["zip", "salary", "degree"].forEach((k) =>
          el(k).addEventListener("input", render),
        );
        MV.share("payResult", () =>
          el("payResult").hidden ? null : MV.collect(["zip", "job"]),
        );
      }
      labels();
      MV.restore(full ? ["zip", "job"] : ["job"]);
      ["job", "age"].forEach((k) => el(k).addEventListener("input", render));
      new MutationObserver(() => {
        labels();
        render();
      }).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["lang"],
      });
      render();
    } catch (e) {
      el("salaryStatus").textContent = t(
        "Could not load wage data. Reload to try again.",
        "No se cargaron los datos salariales. Vuelve a cargar.",
      );
    }
  }
  start();
  return {
    choose(z, cost) {
      active = z;
      budget = cost;
      render();
    },
  };
})();
