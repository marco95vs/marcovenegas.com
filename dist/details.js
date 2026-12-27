const More = (() => {
  const { t, el, usd, pct, num, table, tiles, controls } = Insights;
  function drive(rows, place, data, names, redraw) {
    const premiums = controls(
      "driveCase",
      t(
        "Will the fuel savings cover the upgrade?",
        "¿Se paga la diferencia con el ahorro de energía?",
      ),
      [
        [
          "hybridPremium",
          "Hybrid premium · $",
          "Costo extra del híbrido · $",
          3000,
        ],
        ["evPremium", "EV premium · $", "Costo extra del eléctrico · $", 7500],
      ],
      redraw,
    );
    if (!premiums) return;
    const base = rows[0].costs[3],
      rates = place ? data.states[place.state] : null;
    const lines = rows.map((r, i) => {
      const annual = r.costs[3],
        years = i ? Metrics.payback(premiums[i - 1], base - annual) : null;
      return [
        names[i],
        r.perMile === null ? "—" : usd(r.perMile, 3),
        usd(0.8 * annual),
        "<b>" + usd(annual) + "</b>",
        usd(1.2 * annual),
        rates ? usd(r.annualUnits * rates[i === 2 ? 2 : 1]) : "—",
        i === 0
          ? "—"
          : years === null
            ? t("No payback", "Sin recuperación")
            : num(years, 1) +
              t(" yr", num(years, 1) === "1.0" ? " año" : " años"),
      ];
    });
    el("driveCaseOut").innerHTML =
      "<p>" +
      t(
        "Edit the example purchase-price differences above. Annual costs use your mileage with energy prices 20% below and above your inputs.",
        "Ajusta las diferencias de precio de compra. Los gastos anuales usan tus millas con precios de energía un 20% por debajo y por encima de tus datos.",
      ) +
      "</p>" +
      table(
        [
          t("Vehicle", "Auto"),
          t("Per mile", "Por milla"),
          "−20%",
          t("Annual", "Anual"),
          "+20%",
          place ? place.state + t(" annual", " anual") : "—",
          t("Payback", "Recuperación"),
        ],
        lines,
      ) +
      "<small>" +
      t(
        "Simple payback divides the premium by yearly energy savings versus gas. Compare with your ownership period. No discounting, resale, incentives, chargers or maintenance. State prices use AAA (Dec 26, 2026) and EIA (Oct 2026).",
        "El plazo divide el costo adicional entre el ahorro anual frente a gasolina. Compáralo con el tiempo que tendrás el auto. Se excluyen descuento, reventa, incentivos, cargador y mantenimiento. Precios estatales de AAA (26 dic 2026) y EIA (oct 2026).",
      ) +
      "</small>";
  }
  function loan(p, n, rate, monthly, interest, redraw) {
    const inputs = controls(
      "loanCase",
      t("What if you paid a little more?", "¿Y si pagaras un poco más?"),
      [
        [
          "loanIncome",
          "Annual gross income · $",
          "Ingreso bruto anual · $",
          100000,
          1,
        ],
        [
          "loanExtra",
          "Extra principal / month · $",
          "Capital adicional al mes · $",
          100,
        ],
      ],
      redraw,
    );
    if (!inputs) return;
    const [income, extra] = inputs,
      r = Metrics.quicker(p, n, rate, extra, monthly);
    el("loanCaseOut").innerHTML =
      '<p class="mvResult">' +
      t("Adding ", "Pagar ") +
      usd(extra, 2) +
      t(
        " per month toward principal saves ",
        " extra al mes al capital ahorra ",
      ) +
      usd(Math.max(0, interest - r.interest), 2) +
      t(" in interest.", " de intereses.") +
      "</p>" +
      tiles([
        [
          t("Total interest", "Interés total"),
          usd(interest, 2),
          t("Original schedule", "Plan original"),
        ],
        [
          t("Payment / income", "Pago / ingreso"),
          pct((monthly * 1200) / income, 1),
          t("Before extra payments", "Antes de pagos extra"),
        ],
        [
          t("Months saved", "Meses ahorrados"),
          r.saved,
          r.months + t(" payments left", " pagos restantes"),
        ],
      ]) +
      table(
        [
          t("Monthly extra", "Extra al mes"),
          t("Months", "Meses"),
          t("Interest", "Interés"),
          t("Payment / gross", "Pago / ingreso"),
        ],
        [0, extra, extra * 2].map((x) => {
          const q = Metrics.quicker(p, n, rate, x, monthly);
          return [
            usd(x, 2),
            q.months,
            usd(q.interest, 2),
            pct(
              (Math.min(p * (1 + rate / 1200), monthly + x) * 1200) / income,
              1,
            ),
          ];
        }),
      ) +
      "<small>" +
      t(
        "US commercial banks averaged 7.54% on 60-month new-car loans in August 2026 (Federal Reserve). This test uses the first loan rate and assumes monthly principal payments with no prepayment penalty. Investing the extra cash has a different risk.",
        "Los bancos de EE. UU. promediaron 7.54% en préstamos de auto nuevo a 60 meses en agosto de 2026 (Reserva Federal). Se usa la primera tasa, sin penalización por adelantar capital. Invertir el dinero adicional implica otro riesgo.",
      ) +
      "</small>";
  }
  function credit(valid, p, n, rates, a, b, redraw) {
    const inputs = controls(
      "creditCase",
      t(
        "What does the rate gap cost?",
        "¿Cuánto cuesta la diferencia de tasas?",
      ),
      [
        [
          "cardDebt",
          "Reported card balances · $",
          "Saldos reportados · $",
          1800,
        ],
        ["cardLimit", "Total card limits · $", "Límites totales · $", 10000, 1],
      ],
      redraw,
    );
    if (!inputs) return;
    const [debt, limit] = inputs;
    const delta =
      Math.abs(payment(p, n, rates[a]) - payment(p, n, rates[b])) * n;
    el("creditCaseOut").innerHTML =
      (valid
        ? '<p class="mvResult">' +
          t(
            "The two US score bands differ by ",
            "Los dos grupos de EE. UU. difieren en ",
          ) +
          num(Math.abs(rates[a] - rates[b]), 2) +
          t(" percentage points, or ", " puntos porcentuales, o ") +
          usd(delta, 2) +
          t(" in total interest over ", " en intereses durante ") +
          n +
          t(" months.", " meses.") +
          "</p>"
        : "") +
      tiles([
        [
          t("Card utilization", "Uso de crédito"),
          pct((debt * 100) / limit, 1),
          t("All balances ÷ total limits", "Saldos entre límites totales"),
        ],
        [
          t("30% of limits", "30% de los límites"),
          usd(limit * 0.3, 2),
          t(
            "Reference, not a scoring cutoff",
            "Referencia, no un umbral de puntaje",
          ),
        ],
      ]) +
      table(
        [
          t("Reported balance", "Saldo reportado"),
          t("Utilization", "Utilización"),
        ],
        [0.5, 1, 1.5].map((v) => [
          usd(v * debt, 2),
          pct((100 * v * debt) / limit, 1),
        ]),
      ) +
      "<small>" +
      t(
        "Experian national auto APRs, Q2 2026. Utilization is a separate example. The CFPB notes a common guideline below 30%. A specific rate or score change is never guaranteed.",
        "Tasas nacionales de auto de Experian, T2 2026. La utilización es un ejemplo aparte. El CFPB menciona la guía de mantenerse por debajo del 30%. No se garantiza una tasa ni un cambio de puntaje.",
      ) +
      "</small>";
  }
  function market(list, benchmark, cpi) {
    const target = el("riskCase");
    target.hidden = !list.length;
    if (!list.length) return;
    const rows = [...list];
    if (benchmark && !rows.some((a) => a.symbol === "SP500"))
      rows.push(benchmark);
    const lines = rows.map((a) => {
      const r = Metrics.risk(a, cpi);
      return [
        a.symbol,
        pct(a.cagr),
        pct(r.real),
        pct(r.drop),
        r.drop ? r.peak + " → " + r.trough : "—",
        r.recovery === null
          ? t("Still below", "Sigue por debajo")
          : r.drop
            ? r.recovery + t(" yr", r.recovery === 1 ? " año" : " años")
            : "—",
      ];
    });
    const first = rows[0].first,
      end = first + rows[0].years - 1;
    target.innerHTML =
      "<h2>" +
      t(
        "Buying power and time to recover",
        "Poder adquisitivo y tiempo de recuperación",
      ) +
      "</h2><p>" +
      t(
        "A dollar return can look different after inflation. Compare annualized growth with the US S&P 500.",
        "El rendimiento cambia al descontar la inflación. Compara el crecimiento anualizado con el S&P 500 de EE. UU.",
      ) +
      "</p>" +
      table(
        [
          t("Symbol", "Símbolo"),
          t("Nominal", "Nominal"),
          t("Real", "Real"),
          t("Worst drop", "Caída máxima"),
          t("Peak → low", "Máximo → mínimo"),
          t("Low → recovery", "Mínimo → recuperación"),
        ],
        lines,
      ) +
      "<small>" +
      t(
        "December CPI-U, US cities",
        "IPC-U de diciembre, ciudades de EE. UU.",
      ) +
      " · " +
      (first - 1) +
      " – " +
      end +
      " · " +
      t(
        "Peak and low use year-end closes, including the starting balance. Falls within a year can be larger. Recovery runs from the low to the first year-end back at the previous peak.",
        "Se miden saldos al cierre de cada año y al inicio. Las caídas dentro del año pueden ser mayores. La recuperación va del mínimo al primer cierre que recupera el máximo previo.",
      ) +
      "</small>" +
      "<h3>" +
      t(
        "Sensitivity to annual inflation",
        "Sensibilidad a la inflación anual",
      ) +
      "</h3>" +
      table(
        [t("Real return", "Rendimiento real"), "2%", "3%", "4%"],
        rows.map((a) => [
          a.symbol,
          ...[2, 3, 4].map((i) => pct(100 * ((100 + a.cagr) / (100 + i) - 1))),
        ]),
      ) +
      "<small>" +
      t(
        "Fixed inflation scenarios hold nominal performance constant. Only the first table uses observed inflation.",
        "Los escenarios fijos mantienen el rendimiento nominal. Solo la primera tabla usa inflación observada.",
      ) +
      "</small>";
  }
  return { drive, loan, credit, market };
})();
