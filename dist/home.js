(() => {
  const get = (id) => document.getElementById(id),
    t = MV.tr;
  const money = (v, n = 0) =>
    v.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: n,
      maximumFractionDigits: n,
    });
  const load = (path) =>
    fetch(path).then((r) => {
      if (!r.ok) throw Error(path);
      return r.json();
    });
  let geo,
    index,
    market,
    energy,
    home,
    pins,
    active = "92101",
    sample = true,
    submitted = false,
    facts = [],
    pointer = 0;
  const map = get("dotmap"),
    ctx = map.getContext("2d");
  const pinName = ([zip, city, state]) => city + ", " + state + " · " + zip;
  const nearest = (e) => {
    const r = map.getBoundingClientRect(),
      x = ((e.clientX - r.left) * 900) / r.width + 50,
      y = ((e.clientY - r.top) * 500) / r.height + 60;
    return pins.reduce((a, p) =>
      Math.hypot(x - p[3], y - p[4]) < Math.hypot(x - a[3], y - a[4]) ? p : a,
    );
  };
  function draw() {
    ctx.setTransform(2, 0, 0, 2, -100, -120);
    ctx.clearRect(50, 60, 900, 500);
    ctx.fillStyle = "#507599";
    for (const k of geo.dots)
      ctx.fillRect(
        Math.floor(k / 128) * 6 - 1.8,
        (k % 128) * 6 - 1.8,
        3.6,
        3.6,
      );
    for (const p of pins) {
      ctx.beginPath();
      ctx.arc(p[3], p[4], 4.7, 0, Math.PI * 2);
      ctx.fillStyle = "#93eff0";
      ctx.fill();
    }
    ctx.font = "bold 20px Arial";
    ctx.strokeStyle = "#101f35";
    ctx.lineWidth = 6;
    ctx.fillStyle = "#f5faff";
    ctx.lineJoin = "round";
    for (const [z, dx, dy] of [
      ["98101", 10, 0],
      ["92101", -108, 25],
      ["80202", 10, -12],
      ["60601", -36, -22],
      ["10001", 9, -16],
      ["77002", 7, 30],
      ["33130", 7, 4],
      ["99501", 4, 32],
      ["96813", 13, 8],
    ]) {
      const p = pins.find((row) => row[0] === z);
      if (!p) continue;
      let label = z === "99501" ? "AK" : z === "96813" ? "HI" : p[1];
      ctx.strokeText(label, p[3] + dx, p[4] + dy);
      ctx.fillText(label, p[3] + dx, p[4] + dy);
    }
    const point = pins.find((p) => p[0] === active);
    if (point) {
      ctx.beginPath();
      ctx.arc(point[3], point[4], 11, 0, Math.PI * 2);
      ctx.fillStyle = "#ffce8f";
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    map.setAttribute(
      "aria-label",
      t(
        "US postal locations. Choose a city using the list above.",
        "Zonas postales de EE. UU. Elige una ciudad de la lista superior.",
      ),
    );
  }
  function render() {
    if (!index) return;
    const z = active,
      place = Driving.prices(z, index, energy),
      h = housing.lookup(z, place.state, index, home);

    const title = pins.find((p) => p[0] === z);
    get("placePicker").options[0].textContent = t(
      "Choose a city",
      "Elige una ciudad",
    );
    get("placePicker").value = title ? z : "";
    get("town").textContent = title ? pinName(title) : place.region + " · " + z;
    get("hover").textContent = t(
      "Choose a dot to use its ZIP",
      "Selecciona un punto para usar su código postal",
    );
    draw();
    const trip = Driving.estimate({
      miles: 40,
      split: false,
      days: 5,
      weeks: 50,
      cars: [energy.gas[0], energy.hybrid[0], energy.ev[0]],
      gas: place.gas,
      power: place.power,
    });
    const costs = trip.rows.map((r) => r.costs[2]),
      low = Math.min(...costs),
      best = costs.indexOf(low);
    Pay.choose(z, h.rent + low, sample, submitted);
    submitted = false;
    get("reportType").textContent = sample
      ? t(
          "Example · Business analyst in San Diego",
          "Ejemplo · Analista de negocios en San Diego",
        )
      : t("Your comparison", "Tu comparación");
    const names = [
      t("Gas", "Gasolina"),
      t("Hybrid", "Híbrido"),
      t("Electric", "Eléctrico"),
    ];
    const basis = (k) =>
      h[k + "Tier"] === "ZIP"
        ? "ZIP " + z
        : h[k + "Tier"] === "Prefix"
          ? z.slice(0, 3) + "xx · " + h[k + "Count"] + " ZIPs"
          : place.state + t(" · state median", " · mediana estatal");
    const sp = market.rows.find((r) => r[0] === "SP500"),
      history = performance(sp, 10);
    const go = (k) =>
      "/" +
      k +
      "/" +
      (document.documentElement.lang === "es" ? "?lang=es" : "") +
      (["commute", "housing"].includes(k) ? "#s?zip=" + z : "");
    const principal = payment(h.price * 0.8, 360, home.mortgage.percent);
    const card = (tool, caption, number, sub) =>
      '<a href="' +
      go(tool) +
      '"><strong>' +
      caption +
      " ↗</strong><b>" +
      number +
      "</b><small>" +
      sub +
      "</small></a>";
    get("summary").textContent =
      t(
        `Budget about ${money(h.rent + low)} a month for these two bills. That’s ${money(h.rent)} for rent and utilities plus ${money(low)} for the ${names[best].toLowerCase()} car’s energy. `,
        `Calcula unos ${money(h.rent + low)} al mes para estos dos gastos. Son ${money(h.rent)} de renta y servicios más ${money(low)} de energía para el auto ${best === 0 ? "de gasolina" : names[best].toLowerCase()}. `,
      ) +
      (h.rentTier === "State"
        ? t(
            "Local rent is missing, so we used the 2020–24 statewide median for homes of all sizes. ",
            "Falta la renta local. Usamos la mediana estatal de 2020 a 2024 para viviendas de todos los tamaños. ",
          )
        : h.rentTier === "Prefix"
          ? t(
              "The rent estimate is based on two-bedroom homes in ZIPs starting with ",
              "La renta se estima para dos recámaras en códigos que empiezan con ",
            ) +
            z.slice(0, 3) +
            ". "
          : t(
              "Rent is the two-bedroom benchmark for this ZIP. ",
              "La renta es la referencia de dos recámaras para este código postal. ",
            )) +
      t(
        "We used the lowest of three energy bills for 40 miles a day, 250 days a year. Try your own route below.",
        "Usamos el menor costo de energía de tres autos para 40 millas diarias, 250 días por año. Prueba tu propia ruta.",
      );
    get("stats").innerHTML = [
      card(
        "housing",
        h.rentTier === "State"
          ? t("Monthly rent", "Renta mensual")
          : t("2-bed gross rent", "Renta de 2 recámaras"),
        money(h.rent),
        basis("rent") +
          (h.rentTier === "State"
            ? t(" · all sizes, 2020–24", " · todos los tamaños, 2020–24")
            : t(
                " · FY 2027, utilities included",
                " · 2027, incluye servicios",
              )),
      ),
      card(
        "housing",
        h.priceTier === "State"
          ? t("Home value", "Valor de vivienda")
          : t("Median sale price", "Mediana de venta"),
        money(h.price),
        basis("price") +
          (h.priceTier === "State"
            ? " · 2024"
            : t(" · 3 months to Nov 2026", " · 3 meses a nov 2026")),
      ),
      card(
        "housing",
        t("Loan payment only", "Solo la hipoteca"),
        money(principal),
        t(
          "Before tax, insurance and HOA · 20% down, 30 years at ",
          "Sin predial, seguros ni HOA · 20% de enganche, 30 años al ",
        ) +
          home.mortgage.percent +
          "%",
      ),
      card(
        "commute",
        t("Lowest energy bill", "Menor gasto de energía"),
        money(low, 2),
        names[best] +
          t(" · per month at 10,000 mi/yr", " · al mes por 10,000 mi/año"),
      ),
      card(
        "commute",
        t("Gas / electricity", "Gasolina / luz"),
        money(place.gas, 2) + " / " + money(place.power, 3),
        place.region +
          t(" per gal · ", " por gal · ") +
          (place.utility || place.name) +
          t(" per kWh", " por kWh"),
      ),
      card(
        "stocks",
        "S&P 500 · 2016–2025",
        history.cagr.toFixed(2) + "%",
        t(
          "Annualized with dividends. $10,000 grew to " +
            money(history.value) +
            ".",
          "Anualizado con dividendos. $10,000 crecieron a " +
            money(history.value) +
            ".",
        ),
      ),
    ].join("");
    const ref = (url, s) =>
      '<a rel="noreferrer" target="_blank" href="' + url + '">' + s + "</a>";
    get("sdat").innerHTML =
      t(
        "Rent is a housing benchmark. State home values are older proxies. Mortgage excludes taxes, insurance and dues. Driving uses combined EPA ratings for the three 2025 defaults at 40 miles per day, 250 days a year. Fuel and electricity are dated averages. Returns are historical. Map dots approximate postal locations.",
        "La renta es una referencia. Los valores estatales son estimaciones anteriores. La hipoteca excluye predial, seguros y cuotas. Los traslados usan los tres modelos 2025 y rendimientos combinados EPA para 40 millas al día, 250 días al año. Los precios de energía son promedios publicados. Los rendimientos son históricos. Los puntos son aproximados.",
      ) +
      "<br>" +
      [
        ref(housing.reference("rent", z, h, home), t("Rent", "Renta")),
        ref(housing.reference("price", z, h, home), t("Homes", "Viviendas")),
        ref(home.sources.mortgage, "Freddie Mac"),
        ref(energy.sources[place.gasSource], t("Gas", "Gasolina")),
        ref(energy.sources[place.powerSource], t("Power", "Luz")),
        ref(energy.sources.guide, "EPA"),
        ref(sp[4], "S&P 500"),
        ref("/commute/zips.json", "ZIP"),
      ].join(" · ");
    document
      .querySelectorAll(
        'a[data-dest="/housing/"],a[data-dest="/commute/"],.mvpaths a',
      )
      .forEach((a) => {
        for (let k of ["housing", "commute"])
          if (a.pathname === "/" + k + "/") a.href = go(k);
      });
    get("startHere").href = go("commute");
    const scale = Math.max(...costs);
    get("barRows").innerHTML = costs
      .map(
        (v, i) =>
          '<div class="observation"><span>' +
          names[i] +
          '</span><span><i style="width:' +
          (scale ? (100 * v) / scale : 0) +
          "%;background:" +
          ["#ffce8f", "#98e9de", "#a6baff"][i] +
          '"></i></span><b>' +
          money(v, 2) +
          "</b></div>",
      )
      .join("");
    get("miniStudy").textContent =
      t("At ZIP ", "En el ZIP ") +
      z +
      t(
        ", the EV and hybrid cost the same to run at ",
        ", el eléctrico y el híbrido gastan lo mismo a ",
      ) +
      money(trip.breakEven, 4) +
      t(
        "/kWh. Compare that with your charging price before paying more for a car. The bars compare two RAV4s and a Model Y, all from 2025.",
        "/kWh. Compara ese valor con tu tarifa de carga antes de pagar más por un auto. Las barras comparan dos RAV4 y un Model Y, todos de 2025.",
      );
    facts = [
      t(
        "At this mileage, a 10¢ rise per gallon adds ",
        "Con este recorrido, 10 centavos más por galón agregan ",
      ) +
        money(trip.rows[0].annualUnits * 0.1) +
        t(
          " a year to the gas car's fuel bill.",
          " al gasto anual del auto de gasolina.",
        ),
      t("The S&P 500 lost money in ", "El S&P 500 perdió valor en ") +
        history.losses +
        t(
          " of the ten years from 2016 to 2025, yet $1,000 grew to ",
          " de los diez años de 2016 a 2025, pero $1,000 crecieron a ",
        ) +
        money(history.value / 10) +
        t(" with dividends reinvested.", " con dividendos reinvertidos."),
      t(
        "A mortgage rate one point higher would add ",
        "Una tasa hipotecaria un punto mayor sumaría ",
      ) +
        money(
          payment(h.price * 0.8, 360, home.mortgage.percent + 1) - principal,
        ) +
        t(" to this monthly payment.", " a esta mensualidad."),
    ];
  }
  function choose(z, focus = true) {
    if (!index) return;
    const valid = Driving.resolve(z, index);
    get("areaCode").setAttribute("aria-invalid", !valid);
    get("locationError").textContent = valid
      ? ""
      : t(
          "Try a US ZIP like 92101. If three digits span more than one state, enter all five. Results still show ",
          "Ingresa los 5 dígitos de un ZIP de EE. UU. o un prefijo de 3 de un solo estado. Prueba 92101. Se muestran los datos de ",
        ) +
        active +
        ".";
    if (!valid) {
      get("areaCode").focus();
      return;
    }
    if (focus && !Pay.validate()) return;
    sample = false;
    submitted = true;
    active = z;
    get("areaCode").value = z;
    render();
    if (focus) {
      get("digest").focus({ preventScroll: true });
      get("digest").scrollIntoView({ block: "start" });
    }
  }
  Promise.all([
    load("/map.json"),
    load("/commute/zips.json"),
    load("/commute/data.json"),
    housing.load(),
    load("/stocks/returns.json"),
    Pay.ready,
  ])
    .then(([g, z, c, h, m]) => {
      geo = g;
      index = Driving.unpack(z.ranges);
      energy = c;
      home = h;
      market = m;
      pins = geo.pins.sort((a, b) => a[1].localeCompare(b[1]));
      const list = get("placePicker");
      list.add(new Option("", ""));
      pins.forEach((p) => list.add(new Option(pinName(p), p[0])));
      list.onchange = () => {
        if (list.value) choose(list.value);
      };
      map.onpointermove = (e) =>
        (get("hover").textContent = pinName(nearest(e)));
      map.onclick = (e) => choose(nearest(e)[0]);
      get("reportButton").disabled = false;
      get("change").onclick = () =>
        get("areaCode").focus({ preventScroll: true });
      get("areaCode").oninput = () => {
        get("locationError").textContent = "";
        get("areaCode").removeAttribute("aria-invalid");
      };
      get("postal").onsubmit = (e) => {
        e.preventDefault();
        choose(get("areaCode").value.trim());
      };
      document
        .querySelectorAll("[data-zip]")
        .forEach((b) => (b.onclick = () => choose(b.dataset.zip)));
      get("nextFact").onclick = () =>
        (get("facttext").textContent = facts[pointer++ % facts.length]);
      get("fun").onclick = () => {
        get("nextFact").click();
        get("factbox").showModal();
      };
      get("closeFact").onclick = () => get("factbox").close();
      new MutationObserver(() => {
        render();
        if (get("locationError").textContent)
          choose(get("areaCode").value, false);
      }).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["lang"],
      });
      render();
      if (MV.saved.has("zip")) choose(MV.saved.get("zip"), false);
      if (location.hash === "#tour") get("tour").open = true;
      MV.share("digest", () => ({
        zip: active,
        ...Pay.share(),
        rate: get("rate").value,
      }));
    })
    .catch(() => {
      get("locationError").textContent = t(
        "Could not load benchmarks. Reload or open a tool below.",
        "No se cargaron las referencias. Vuelve a cargar o usa una herramienta.",
      );
    });
})();
