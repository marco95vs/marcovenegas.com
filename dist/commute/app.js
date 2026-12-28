"use strict";
const $ = (id) => document.getElementById(id),
  number = (id) => $(id).valueAsNumber;
const words = [...document.querySelectorAll("[data-es]")].map((n) => [
  n,
  n.textContent,
]);
const money = (x) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    x,
  );
const num = (x, places = 1) =>
  x.toLocaleString("en-US", { maximumFractionDigits: places });
const categories = ["gas", "hybrid", "ev"],
  tones = ["#ffbc95", "#bfaaff", "#79ddff"];
let es = new URLSearchParams(location.search).get("lang") === "es",
  split = false;
let data,
  index,
  place,
  plan = "average",
  ownGas = false,
  ownPower = false,
  last;
const t = (a, b) => (es ? b : a);
const kinds = () =>
  es ? ["Gasolina", "Híbrido", "Eléctrico"] : ["Gas", "Hybrid", "Electric"];
const periods = () =>
  es
    ? ["Diario", "Semanal", "Mensual", "Anual"]
    : ["Daily", "Weekly", "Monthly", "Annual"];
const link = (url, label) =>
  '<a target="_blank" rel="noopener noreferrer" href="' +
  url +
  '">' +
  label +
  "</a>";
const src = (k, label) =>
  link(data.sources[k], label) + " · " + data.periods[k];
const labels = () => ({
  average: t("Residential average", "Promedio residencial"),
  dr1: "SDG&E DR · " + t("Tier 1", "Nivel 1"),
  dr2: "SDG&E DR · " + t("Tier 2", "Nivel 2"),
  superWinter: t(
    "EV-TOU-5 · Winter super off-peak",
    "EV-TOU-5 · Invierno, horario supervalle",
  ),
  superSummer: t(
    "EV-TOU-5 · Summer super off-peak",
    "EV-TOU-5 · Verano, horario supervalle",
  ),
  manual: t("My charging rate", "Mi tarifa de recarga"),
});
function plans() {
  $("tariff").hidden = !place || place.state !== "CA";
  $("plan").replaceChildren();
  const opts = ["average"];
  if (place?.state === "CA")
    opts.push(...Object.keys(data.utility).filter((k) => k !== place.utility));
  if (place?.utility === "SDG&E") opts.push(...Object.keys(data.sdge));
  opts.push("manual");
  for (const k of opts) {
    const caption = labels()[k] || k + " · " + t("average", "promedio");
    const p = data.sdge[k] ?? data.utility[k] ?? place?.power;
    $("plan").add(
      new Option(caption + (k === "manual" || p == null ? "" : " · $" + p), k),
    );
  }
  $("plan").value = plan;
}
function setLocation() {
  place = Driving.prices($("zip").value.trim(), index, data);
  plan = place ? "average" : "manual";
  ownGas = ownPower = !place;
  $("gasprice").value = place?.gas ?? "";
  $("power").value = place?.power ?? "";
  plans();
  calculate();
}
function sources() {
  const zip = $("zip").value;
  const valid = !!place || /^[0-9]{5}$/.test(zip);
  $("zip").setAttribute("aria-invalid", !valid);
  $("area").textContent = place
    ? place.region +
      (place.region === place.name
        ? t(" · state average", " · promedio estatal")
        : t(" · metro average", " · promedio metropolitano"))
    : valid
      ? t(
          "Outside coverage. Enter both prices.",
          "Sin cobertura. Ingresa ambos precios.",
        )
      : t(
          "Use 3 digits or all 5 for an unknown or multi-state prefix.",
          "Usa 3 dígitos o los 5 si el prefijo falta o abarca varios estados.",
        );
  let manual = t("Your price", "Tu precio");
  $("gasref").innerHTML = ownGas
    ? manual
    : src(place.gasSource, place.gasSource === "metros" ? "BLS / FRED" : "AAA");
  let ref = manual;
  if (!ownPower) {
    if (plan === "average")
      ref = place.utility
        ? src("utility", place.utility + " · CPUC")
        : src("electricity", "EIA · " + place.name);
    else if (data.utility[plan]) ref = src("utility", plan + " · CPUC");
    else ref = src(plan.startsWith("dr") ? "sdge" : "tou", "SDG&E");
  }
  $("powerref").innerHTML = ref;
}
function buildModels() {
  $("models").replaceChildren();
  $("bars").replaceChildren();
  for (const [i, key] of categories.entries()) {
    const card = document.createElement("div");
    card.className = "model";
    card.style.setProperty("--tone", tones[i]);
    card.innerHTML =
      '<label><span class="mark"></span><span id="type' +
      i +
      '"></span><select id="car' +
      i +
      '"></select></label><div class="custom" id="custom' +
      i +
      '" hidden></div><div class="specs small" id="spec' +
      i +
      '"></div>';
    $("models").append(card);
    const pick = $("car" + i);
    const year = document.createElement("select");
    year.id = "yr" + i;
    const tag = document.createElement("label");
    tag.style.display = "block";
    tag.style.marginBottom = "10px";
    tag.innerHTML = '<span id="yt' + i + '"></span>';
    tag.append(year);
    card.prepend(tag);
    const makeTag = document.createElement("label");
    makeTag.style.cssText = "display:block;margin-bottom:10px";
    makeTag.innerHTML =
      '<span id="makeTitle' +
      i +
      '"></span><select id="make' +
      i +
      '"></select>';
    tag.after(makeTag);
    $("make" + i).onchange = () => {
      fillModels(i, null, $("make" + i).value);
      updateModels();
      calculate();
    };
    for (const n of [2026, 2025, 2024, 2023, 2022, 2021, 2020])
      year.add(new Option(n, n));
    year.value = "2025";
    year.onchange = () => {
      fillModels(i, null, $("make" + i).value);
      updateModels();
      calculate();
    };
    fillModels(i);
    pick.onchange = () => {
      updateModels();
      calculate();
    };
    const row = document.createElement("div");
    row.className = "metric";
    row.style.setProperty("--tone", tones[i]);
    row.innerHTML =
      '<div class="flex"><span id="label' +
      i +
      '"></span><b id="amount' +
      i +
      '"></b></div><div class="track"><i id="bar' +
      i +
      '"></i></div><div class="desc" id="sub' +
      i +
      '"></div>';
    $("bars").append(row);
    for (const [j, rating] of ["city", "hwy", "comb"].entries()) {
      const label = document.createElement("label");
      label.innerHTML =
        '<span></span><input type="number" inputmode="decimal" min="0.1" max="1000" step="any" required id="' +
        rating +
        i +
        '" value="' +
        data[key][0][j + 1] +
        '">';
      $("custom" + i).append(label);
    }
  }
}
function catalog(i) {
  const year = $("yr" + i).value;
  return (year === "2025" ? data : data.years[year])[categories[i]];
}
function fillModels(i, saved = null, preferred = null) {
  const pick = $("car" + i),
    make = $("make" + i),
    cars = catalog(i);
  const brand = (r) => r[0].split(" ")[0];
  const brands = [...new Set(cars.map(brand))].sort((a, b) =>
    a.localeCompare(b, "en"),
  );
  const match = cars.find((r) => String(r[4]) === saved);
  make.replaceChildren(...brands.map((b) => new Option(b, b)));
  make.value = match
    ? brand(match)
    : brands.includes(preferred)
      ? preferred
      : brand(cars[0]);
  const choices = cars.filter((r) => brand(r) === make.value);
  pick.replaceChildren();
  for (const [name, c, h, m, id] of [...choices].sort((a, b) =>
    a[0].localeCompare(b[0], "en", { numeric: true }),
  ))
    pick.add(new Option(name.slice(make.value.length + 1), id));
  pick.add(new Option("", "custom"));
  pick.value = saved === "custom" ? "custom" : String((match || choices[0])[4]);
}
function getCars() {
  return categories.map((key, i) => {
    const chosen = catalog(i).find(
      (row) => String(row[4]) === $("car" + i).value,
    );
    if (chosen)
      return [$("yr" + i).value + " " + chosen[0], ...chosen.slice(1)];
    return [
      t("Custom ", "Personalizado · ") + kinds()[i],
      number("city" + i),
      number("hwy" + i),
      number("comb" + i),
      null,
    ];
  });
}
function vehicleSource(id) {
  if (String(id).startsWith("epa-")) return data.years[id.split("-")[1]].source;
  return typeof id === "string"
    ? data.sources.guide
    : data.sources.car + id + ".shtml";
}
function updateModels() {
  getCars().forEach(([name, c, h, m, id], i) => {
    const box = $("custom" + i),
      unit = i === 2 ? "MPGe" : "MPG";
    $("makeTitle" + i).textContent = t("Make", "Marca");
    $("type" + i).textContent = t("Model", "Modelo");
    $("yt" + i).textContent =
      kinds()[i] + t(" · Model year", " · Año del modelo");
    $("car" + i).lastElementChild.textContent = t(
      "Other model · enter ratings",
      "Otro modelo · ingresar rendimiento",
    );
    box.hidden = !!id;
    [...box.children].forEach((label, j) => {
      label.hidden = split ? j === 2 : j !== 2;
      label.firstElementChild.textContent =
        (es
          ? ["Ciudad", "Carretera", "Combinado"]
          : ["City", "Highway", "Combined"])[j] +
        " " +
        unit;
      label.style.gridColumn = split ? "auto" : "1/-1";
    });
    $("spec" + i).innerHTML = id
      ? link(
          vehicleSource(id),
          typeof id === "string"
            ? "EPA · " + $("yr" + i).value + " PDF"
            : "EPA",
        ) +
        " · " +
        c +
        " " +
        t("city", "ciudad") +
        " / " +
        h +
        " " +
        t("hwy", "carretera") +
        " / " +
        m +
        " " +
        t("combined", "combinado") +
        " " +
        unit
      : link(
          "https://www.fueleconomy.gov/feg/findacar.shtml",
          t("Look up your EPA ratings", "Busca tu rendimiento EPA"),
        );
  });
}
function calculate() {
  sources();
  const config = {
    split,
    gas: number("gasprice"),
    power: number("power"),
    days: number("days"),
    weeks: number("weeks"),
    miles: number("miles"),
    city: number("city"),
    highway: number("highway"),
    cars: getCars(),
  };
  const length = config.city + config.highway;
  $("sum").textContent = Number.isFinite(length)
    ? num(length, 2) +
      t(" miles per day, round trip", " millas diarias de ida y vuelta")
    : "";
  let result;
  try {
    if (!place && !/^\d{5}$/.test($("zip").value)) throw Error("zip");
    result = Driving.estimate(config);
  } catch (error) {
    const e = {
      zip: t(
        "Enter 3 or 5 digits. Use 5 if this prefix is unavailable.",
        "Ingresa 3 o 5 dígitos. Usa 5 si falta el prefijo.",
      ),
      price: t(
        "Check both prices. Use $0–100/gal and $0–10/kWh.",
        "Revisa los precios. Usa $0–100/gal y $0–10/kWh.",
      ),
      distance: t(
        "Check your route. Enter 0–2,000 daily miles.",
        "Revisa el recorrido. Ingresa de 0 a 2,000 millas diarias.",
      ),
      schedule: t(
        "Use 1–7 whole days and 1–52 whole weeks.",
        "Usa de 1 a 7 días y de 1 a 52 semanas enteras.",
      ),
      ratings: t(
        "Enter positive efficiency ratings up to 1,000.",
        "Ingresa rendimientos positivos de hasta 1,000.",
      ),
    };
    $("peek").textContent = t("Check entries", "Revisa los datos");
    $("message").textContent =
      e[error.message] || t("Check entries", "Revisa los datos");
    $("message").hidden = false;
    $("driveCase").hidden = true;
    $("answer").hidden = true;
    $("insight").textContent = "";
    $("verdict").hidden = true;
    $("export").disabled = true;
    last = null;
    return;
  }
  $("message").hidden = true;
  $("answer").hidden = false;
  $("export").disabled = false;
  const { rows, breakEven, mileage } = result;
  $("driveCase").hidden = false;
  Insights.dollars(["hybridPremium", "evPremium"]);
  More.drive(rows, place, data, kinds(), calculate);
  const annual = rows.map((r) => r.costs[3]),
    min = Math.min(...annual),
    max = Math.max(...annual);
  const winner = annual.indexOf(min),
    names = kinds(),
    tied = annual.filter((v) => money(v) === money(min)).length > 1;
  const best = tied ? t("Tie", "Empate") : names[winner],
    savings = annual[0] - min;
  const nextCost = [...annual].sort((a, b) => a - b)[1];
  MV.take(
    "winner",
    !mileage
      ? t(
          "Add miles to compare a trip.",
          "Agrega millas para comparar tu viaje.",
        )
      : tied
        ? t(
            "Several cars tie for the lowest energy bill.",
            "Varios autos empatan en el menor gasto de energía.",
          )
        : t(
            `For ${config.days} commute days a week, the ${rows[winner].model} costs ${money(rows[winner].costs[1])} a week in fuel or charging. That’s ${money((nextCost - min) / 12)} less per month than the next cheapest car.`,
            `Con ${config.days} días de traslado por semana, el ${rows[winner].model} gasta ${money(rows[winner].costs[1])} por semana en gasolina o recarga. Ahorras ${money((nextCost - min) / 12)} al mes frente al segundo más económico.`,
          ),
  );
  $("winner").textContent =
    best + t(" · Annual energy bill", " · Gasto anual de energía");
  $("yearCost").textContent = money(min);
  $("peek").textContent = best + " · " + money(min) + t("/yr", "/año");
  $("lead").textContent = !mileage
    ? t(
        "No miles driven. All three costs are zero.",
        "Sin recorrido, los tres costos son cero.",
      )
    : tied
      ? t(
          "Two or more estimates tie to the nearest cent.",
          "Dos o más resultados coinciden al centavo.",
        )
      : winner === 0
        ? t(
            "Gas costs " +
              money(Math.min(...annual.slice(1)) - min) +
              " less per year than the next option.",
            "La gasolina cuesta " +
              money(Math.min(...annual.slice(1)) - min) +
              " menos al año que la siguiente opción.",
          )
        : t(
            money(savings) + " less per year than the gas car.",
            "Ahorras " + money(savings) + " al año frente al auto de gasolina.",
          );
  rows.forEach((r, i) => {
    $("label" + i).textContent = names[i];
    $("amount" + i).textContent = money(annual[i]);
    $("bar" + i).style.width = (max ? (100 * annual[i]) / max : 0) + "%";
    $("sub" + i).textContent =
      r.model + (mileage ? " · " + num(r.perMile * 100, 2) + "¢/mi" : "");
  });
  $("totals").replaceChildren();
  periods().forEach((title, i) => {
    const row = $("totals").insertRow();
    row.insertCell().textContent = title;
    for (const r of rows) row.insertCell().textContent = money(r.costs[i]);
  });
  $("annual").textContent =
    num(mileage, 2) +
    t(" miles per year", " millas al año") +
    " · " +
    config.days * config.weeks +
    t(" driving days", " días de traslado");
  $("insight").innerHTML =
    breakEven === null
      ? ""
      : t(
          "At <strong>$" +
            breakEven.toFixed(4) +
            "/kWh</strong>, the EV and hybrid break even. Below that rate the EV costs less to drive.",
          "A <strong>$" +
            breakEven.toFixed(4) +
            "/kWh</strong>, el eléctrico y el híbrido cuestan lo mismo. Por debajo de esa tarifa, el eléctrico cuesta menos.",
        );
  const runner = rows.slice().sort((a, b) => a.costs[3] - b.costs[3])[1];
  const edge = runner.costs[3] - min;
  const v = $("verdict");
  v.hidden = false;
  v.innerHTML =
    "<strong>" +
    t("What this means for your commute", "Qué implica para tus traslados") +
    "</strong>";
  v.append(
    tied
      ? t(
          "The lowest energy bills are tied. Compare the purchase price, insurance and time spent charging or refueling.",
          "Hay un empate en el menor gasto de energía. Compara precio, seguro y tiempo de carga o de repostaje.",
        )
      : t(
          rows[winner].model +
            " saves " +
            money(edge / 12) +
            " a month on average versus " +
            runner.model +
            ". At these rates, five years of driving would offset up to " +
            money(5 * edge) +
            " in extra purchase cost. ",
          rows[winner].model +
            " ahorra en promedio " +
            money(edge / 12) +
            " al mes frente a " +
            runner.model +
            ". Con estas tarifas, cinco años de ahorro cubrirían hasta " +
            money(5 * edge) +
            " de sobreprecio. ",
        ) +
          (winner === 2
            ? t(
                "Check that you can charge at this rate on your usual schedule. ",
                "Confirma que puedas cargar a esta tarifa en tu horario habitual. ",
              )
            : t(
                "You can refuel without arranging charging stops. ",
                "Puedes usar gasolineras sin planear paradas de recarga. ",
              )) +
          t(
            "Include insurance, maintenance, financing and resale before choosing.",
            "Considera también seguro, mantenimiento, financiamiento y reventa.",
          ),
  );
  last = { config, result };
}
function download() {
  if (!last) return;
  const { config: c, result: r } = last;
  const refs = (id) =>
    $(id).textContent + " " + ($(id).querySelector("a")?.href || "");
  const rows = [
    [
      t("Type", "Tipo"),
      t("Vehicle", "Vehículo"),
      ...periods(),
      t("Annual use", "Uso anual"),
      t("Unit", "Unidad"),
      "USD/mi",
      "EPA URL",
    ],
    ...r.rows.map((v, i) => [
      kinds()[i],
      v.model,
      ...v.costs.map((n) => n.toFixed(2)),
      v.annualUnits.toFixed(3),
      v.unit,
      v.perMile?.toFixed(5) ?? "",
      v.id ? vehicleSource(v.id) : t("Manual", "Manual"),
    ]),
    [],
    ["ZIP", "US " + $("zip").value],
    [t("Area", "Zona"), $("area").textContent],
    [t("Miles per day", "Millas diarias"), r.distance],
    [t("City", "Ciudad"), split ? c.city : ""],
    [t("Highway", "Carretera"), split ? c.highway : ""],
    [t("Days/week", "Días/semana"), c.days],
    [t("Weeks/year", "Semanas/año"), c.weeks],
    ["USD/gal", c.gas, refs("gasref")],
    [
      "USD/kWh",
      c.power,
      refs("powerref"),
      $("plan").selectedOptions[0]?.textContent ?? "",
    ],
    [
      "MPG / MPGe",
      t("City", "Ciudad"),
      t("Highway", "Carretera"),
      t("Combined", "Combinado"),
    ],
    ...c.cars.map((v) => v.slice(0, 4)),
    [
      t(
        "EV vs hybrid break-even USD/kWh",
        "Equilibrio eléctrico e híbrido USD/kWh",
      ),
      r.breakEven?.toFixed(5) ?? "",
    ],
    ["EPA", data.sources.epa],
  ];
  const text = rows
    .map((row) =>
      row.map((x) => '"' + String(x).replace(/"/g, '""') + '"').join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "commute-costs.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function setRoute(on) {
  if (split !== on) {
    if (on) {
      const m = number("miles");
      if (Number.isFinite(m) && m !== number("city") + number("highway")) {
        $("city").value = +(m * 0.5).toFixed(3);
        $("highway").value = +(m - number("city")).toFixed(3);
      }
    } else $("miles").value = +(number("city") + number("highway")).toFixed(4);
  }
  split = on;
  $("mixed").hidden = on;
  $("split").hidden = !on;
  [...$("route").children].forEach((b, i) =>
    b.setAttribute("aria-pressed", i === Number(on)),
  );
  updateModels();
  calculate();
}
function translate() {
  document.documentElement.lang = es ? "es" : "en";
  document.title =
    t("Commuting costs", "Costo del traslado") + " | Marco Venegas";
  for (const [n, en] of words) n.textContent = es ? n.dataset.es : en;
  $("references").innerHTML = [
    src("gas", t("AAA states", "AAA estados")),
    src("ca", t("AAA California", "AAA California")),
    src("metros", t("BLS metro areas", "BLS áreas metropolitanas")),
    src("electricity", t("EIA residential", "EIA residencial")),
    src("utility", t("CPUC residential", "CPUC residencial")),
    src("sdge", "SDG&E DR"),
    src("tou", "SDG&E EV-TOU-5"),
    link(data.sources.zip, "ZIP · v8.0.0"),
  ].join(" &nbsp; / &nbsp; ");
  plans();
  updateModels();
  calculate();
}
async function start() {
  const [raw, geo, years] = await Promise.all(
    ["data", "zips", "years"].map(async (n) => {
      const r = await fetch("/commute/" + n + ".json");
      if (!r.ok) throw Error("Reference data unavailable");
      return r.json();
    }),
  );
  data = raw;
  data.years = years;
  index = Driving.unpack(geo.ranges);
  document.querySelector(".contours").innerHTML = Array.from(
    { length: 29 },
    (_, i) =>
      '<path d="M-20 ' +
      (100 + i * 7) +
      " C110 " +
      (190 + i * 4) +
      " 152 " +
      (125 + i * 4) +
      " 210 " +
      (8 + i * 6) +
      " S310 " +
      (-60 + i * 10) +
      " 368 " +
      (92 + i * 7) +
      '" stroke="hsl(' +
      (190 + 2 * i) +
      ' 90% 72% / .52)" fill="none"/>',
  ).join("");
  buildModels();
  document.querySelectorAll("#mvbar button").forEach(
    (b) =>
      (b.onclick = () => {
        es = b.lang === "es";
        translate();
      }),
  );
  [...$("route").children].forEach((b, i) => (b.onclick = () => setRoute(!!i)));
  $("controls").addEventListener("input", (event) => {
    const id = event.target.id;
    if (event.target.tagName !== "INPUT") return;
    if (id === "zip") {
      setLocation();
      return;
    }
    if (id === "gasprice") ownGas = true;
    if (id === "power") {
      ownPower = true;
      plan = "manual";
      $("plan").value = plan;
    }
    calculate();
  });
  $("plan").onchange = () => {
    plan = $("plan").value;
    ownPower = plan === "manual";
    if (!ownPower)
      $("power").value = data.sdge[plan] ?? data.utility[plan] ?? place.power;
    else $("power").focus();
    calculate();
  };
  $("restore").onclick = setLocation;
  $("export").onclick = download;
  $("reset").onclick = () => {
    split = false;
    document
      .querySelectorAll("input")
      .forEach((n) => (n.value = n.defaultValue));
    categories.forEach((_, i) => {
      $("yr" + i).value = "2025";
      fillModels(i);
    });
    setLocation();
    setRoute(false);
  };
  $("loading").hidden = true;
  document.querySelector("main").hidden = false;
  const routeKeys = [
    "zip",
    "miles",
    "city",
    "highway",
    "days",
    "weeks",
    "yr0",
    "yr1",
    "yr2",
  ];
  const models = categories.flatMap((_, i) => [
    "car" + i,
    "city" + i,
    "hwy" + i,
    "comb" + i,
  ]);
  MV.restore(routeKeys);
  categories.forEach((_, i) =>
    fillModels(i, MV.saved.get("car" + i), MV.saved.get("make" + i)),
  );
  MV.restore(models);
  setLocation();
  split = MV.saved.get("mixed") === "1";
  setRoute(split);
  if (MV.saved.has("plan")) {
    MV.restore(["plan"]);
    $("plan").onchange();
  }
  for (const k of ["gasprice", "power"])
    if (MV.saved.has(k)) {
      MV.restore([k]);
      $(k).dispatchEvent(new Event("input", { bubbles: true }));
    }
  translate();
  MV.share("results", () =>
    last
      ? {
          ...MV.collect([
            ...routeKeys,
            ...models,
            "plan",
            "make0",
            "make1",
            "make2",
            "hybridPremium",
            "evPremium",
          ]),
          mixed: split ? 1 : 0,
          ...(ownGas ? { gasprice: $("gasprice").value } : {}),
          ...(ownPower ? { power: $("power").value } : {}),
        }
      : null,
  );
  const watcher = new IntersectionObserver(
    ([item]) => {
      $("preview").classList.toggle("away", item.isIntersecting);
    },
    { threshold: 0.12 },
  );
  watcher.observe($("results"));
}
start().catch(() => {
  $("loading").textContent = t(
    "Could not load price data. Please reload the page.",
    "No se cargaron los datos. Vuelve a cargar la página.",
  );
});
