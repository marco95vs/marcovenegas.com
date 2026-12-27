// Display names, official names and common job titles all map to the same SOC.
const JobSearch = (() => {
  const normalize = (s) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const groups = {
    care: ["Health care", "Salud"],
    tech: ["Tech & data", "Tecnología y datos"],
    money: ["Finance", "Finanzas"],
    logistics: ["Transportation & logistics", "Transporte y logística"],
    engineering: ["Engineering", "Ingeniería"],
    trades: ["Skilled trades", "Oficios"],
    education: ["Education & public service", "Educación y servicio público"],
    office: ["Business & administration", "Negocios y administración"],
    sales: ["Sales & services", "Ventas y servicios"],
  };
  function rank(jobs, q, es = false) {
    const words = normalize(q)
      .split(" ")
      .filter(Boolean)
      .map(
        (w) =>
          ({
            maestra: "maestro",
            profesora: "profesor",
            enfermera: "enfermero",
            abogada: "abogado",
            medica: "medico",
            doctora: "doctor",
            contadora: "contador",
            ingeniera: "ingeniero",
            conductora: "conductor",
            arquitecta: "arquitecto",
          })[w] || w,
      )
      .map(String);
    const primary = {
      nurse: "29-1141",
      nursing: "29-1141",
      enfermero: "29-1141",
      enfermeria: "29-1141",
      physician: "29-1215",
      doctor: "29-1215",
    }[words.join(" ")];
    return Object.entries(jobs)
      .map(([code, j]) => {
        const names = [...j.names, j.sourceTitle || ""].map(normalize);
        const text = normalize([...names, j.keywords || "", code].join(" "));
        const tokens = text.split(" ");
        if (
          !words.every((w) =>
            tokens.some(
              (v) => v.startsWith(w) || (w.length >= 4 && v.includes(w)),
            ),
          )
        )
          return null;
        const score = !words.length
          ? 0
          : primary === code
            ? 5.5
            : names.includes(words.join(" "))
              ? 6
              : names.some((s) => s.startsWith(words.join(" ")))
                ? 5
                : words.every((w) => tokens.includes(w))
                  ? 4
                  : words.every((w) => names.some((s) => s.includes(w)))
                    ? 3
                    : 1;
        return { code, title: j.names[+es], area: groups[j.group][+es], score };
      })
      .filter(Boolean)
      .sort(
        (a, b) =>
          b.score - a.score || a.title.localeCompare(b.title, es ? "es" : "en"),
      );
  }
  function ageBand(rows, value) {
    if (!Number.isInteger(value) || value < 16 || value > 100) return null;
    const i = rows.findLastIndex((r) => r[0] <= value);
    return {
      range: rows[i + 1]
        ? rows[i][0] + "–" + (rows[i + 1][0] - 1)
        : rows[i][0] + "+",
      weekly: rows[i][1],
    };
  }
  return { rank, ageBand, normalize };
})();
if (typeof module !== "undefined") module.exports = JobSearch;
