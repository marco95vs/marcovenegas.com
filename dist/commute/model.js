// Inputs are round-trip miles. All fuel quantities use US gallons or wall kWh.
const Driving = (() => {
  function unpack(ranges) {
    const index = new Map();
    for (const [key, runs] of Object.entries(ranges)) {
      let cursor = 0;
      for (const token of runs.split(" ")) {
        const [skip, n = "1"] = token.split(":");
        cursor += parseInt(skip, 36);
        const stop = cursor + parseInt(n, 36);
        for (; cursor < stop; cursor++) {
          const code = String(cursor).padStart(5, "0");
          if (index.has(code)) throw Error("Duplicate ZIP " + code);
          index.set(code, key);
        }
      }
    }
    return index;
  }
  // Only use a metro for a prefix if every listed ZIP has that metro.
  // Never guess the state when a prefix crosses a boundary.
  function resolve(zip, index) {
    if (/^[0-9]{5}$/.test(zip)) return index.get(zip);
    if (!/^[0-9]{3}$/.test(zip)) return;
    let match;
    for (let i = 0; i < 100; i++) {
      const key = index.get(zip + String(i).padStart(2, "0"));
      if (!key) continue;
      if (!match) match = key;
      if (match.slice(0, 2) !== key.slice(0, 2)) return;
      if (match !== key) match = key.slice(0, 2);
    }
    return match;
  }
  function prices(zip, index, d) {
    const key = resolve(zip, index);
    if (!key) return null;
    const state = key.slice(0, 2),
      m = key.slice(2);
    const [name, gas, rate] = d.states[state];
    const area = m ? d.metros[+m] : null;
    const utility = state === "CA" && area && +m === 29 ? "SDG&E" : null;
    return {
      state,
      name,
      region: area ? area[0] : name,
      gas: area ? area[1] : gas,
      gasSource: !area ? "gas" : state === "CA" ? "ca" : "metros",
      power: utility ? d.utility[utility] : rate,
      powerSource: utility ? "utility" : "electricity",
      utility,
    };
  }
  function estimate({
    miles,
    city,
    highway,
    split,
    days,
    weeks,
    gas,
    power,
    cars,
  }) {
    if (
      ![days, weeks].every(Number.isInteger) ||
      days < 1 ||
      days > 7 ||
      weeks < 1 ||
      weeks > 52
    )
      throw Error("schedule");
    const distance = split ? city + highway : miles;
    if (
      !(split ? [city, highway] : [miles]).every(
        (x) => Number.isFinite(x) && x >= 0,
      ) ||
      distance > 2000
    )
      throw Error("distance");
    if (
      ![gas, power].every((x) => Number.isFinite(x) && x >= 0) ||
      gas > 100 ||
      power > 10
    )
      throw Error("price");
    const periods = [1, days, (days * weeks) / 12, days * weeks];
    const rows = cars.map(([model, c, h, m, id], i) => {
      if (
        !(split ? [c, h] : [m]).every(
          (x) => Number.isFinite(x) && x > 0 && x <= 1000,
        )
      )
        throw Error("ratings");
      const quantity =
        (i === 2 ? 33.7 : 1) * (split ? city / c + highway / h : distance / m);
      const day = quantity * (i === 2 ? power : gas);
      return {
        model,
        id,
        quantity,
        unit: i === 2 ? "kWh" : "gal",
        perMile: distance ? day / distance : null,
        costs: periods.map((p) => p * day),
        annualUnits: quantity * days * weeks,
      };
    });
    const breakEven = distance ? rows[1].costs[0] / rows[2].quantity : null;
    return { distance, mileage: distance * days * weeks, rows, breakEven };
  }
  return { unpack, resolve, prices, estimate };
})();
if (typeof module !== "undefined") module.exports = Driving;
