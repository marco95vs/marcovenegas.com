# Marco Venegas · Business analytics

An English and Spanish portfolio with an interactive consumer finance case study. The study asks how much a change in the interest rate costs when the amount borrowed and the loan term stay fixed.

## The decision

A **$50.56 difference per month** can look small next to a $30,000 purchase. Over 60 months the higher rate adds **$3,033.83** in interest. The example keeps the term constant so that stretching the loan cannot disguise a higher cost.

| Scenario | Nominal annual rate | Monthly payment | Total interest | Total paid |
| --- | ---: | ---: | ---: | ---: |
| Historical benchmark | 7.54% | $601.71 | $6,102.53 | $36,102.53 |
| Hypothetical offer | 11.00% | $652.27 | $9,136.36 | $39,136.36 |

The [Board of Governors' G.19 series via FRED](https://fred.stlouisfed.org/series/RIFLPBCIANM60NM) reports 7.54% for 60-month new-auto loans at US commercial banks in August 2026. The benchmark is a dated observation. The comparison rate and principal are examples. The study makes no prediction of a lender's offer or an individual's credit score.

## Three views of the same decision

- **Compare rates** holds principal and term constant. The chart accumulates monthly interest charges.
- **Cash vs. financing** holds starting cash and monthly spending capacity constant. Buy now and invest the avoided payments at month-end, or invest the lump sum immediately and pay the loan from monthly income. With a 7.54% loan and an assumed 5% nominal annual return, the projected balances are $40,919.86 and $38,500.76. The $2,419.10 difference is the estimated investment advantage of paying cash. The purchase costs are $30,000 and $36,102.53. Both paths end with the same asset.
- **Debt vs. investing** applies that same budget comparison to an existing fixed-payment debt. If loan and investment rates are equal, the modeled net balances match every month.

Annual rates are divided by 12. Payments are fixed and occur at month-end. The model carries full precision before display, so multiplying rounded payments can produce cent-level differences. Returns may be negative. The examples exclude fees, taxes, variable returns, liquidity constraints and changes in asset value. Educational use only.

## Credit research

**Auto loans.** For a $30,000 new-car loan over 60 months, using the average APR for the 601–660 band (9.71%) instead of 661–780 (6.15%) adds **$3,063.61** in modeled interest. The [Experian Q2 2026 table](https://www.experian.com/blogs/ask-experian/average-car-loan-interest-rates-by-credit-score/) uses VantageScore 4.0. The model uses APR as a proxy for a fixed loan rate. Holding principal and term constant isolates the rate difference. The observed groups can also differ in loan terms, underwriting and borrower mix. The result cannot predict the effect of changing one person's score.

**Credit cards.** For adults with family income under $25,000, **52% of cardholders** carried a balance at least once during the past year. The share was **24% of all adults** in the same income group. The [Federal Reserve 2025 SHED survey, Table 40](https://www.federalreserve.gov/publications/2026-economic-well-being-of-us-households-in-2025-credit.htm) reports that 46% of this group had cards. This explains the gap and illustrates why the population belongs in the metric label. Use published overall estimates, since averaging subgroup percentages would give every group the same weight.

The [research dashboard](dist/research/index.html) reads the [dated observations](dist/research/benchmarks.json) and the same payment function as the calculator. The inputs are public aggregates and hypothetical scenarios. No demographic data are used to infer scores. Review source periods, population definitions, units and usage rights before updating or expanding a dataset.

## Excel workbook

Choose **Download Excel** in the research section or run `python3 verify.py --excel` from a fresh checkout. Both return the same workbook. Its [text-encoded copy](dist/research/Loan_Analysis.xlsx.b64) preserves the binary file for delivery by a static site. The export starts with the published examples, independent of temporary browser entries.

| Sheet | What to review |
| --- | --- |
| Summary | Compare payment differences, interest and projected ending investments. |
| Inputs | Edit the yellow assumptions. Enter annual rates as percentages. |
| Rates | Trace total payments and remaining loan balances. |
| Cash | Separate the purchase price and loan cost from invested balances. |
| Debt | Compare an immediate payoff with keeping a lump sum invested. |
| Scores | Compare five score bands using a common principal and term. |
| Cards | Review age and income groups with both denominators. |
| Audit | Check nine residuals, including identical opening and monthly budgets. |

## Reproduce the results

The [browser model](dist/model.js) calculates the payment using the annuity formula, then rolls the balance forward monthly. The [SQL check](audit.sql) uses a separate approach. It discounts a dollar at each payment date, sums those present values and divides the principal by the sum. A window function then compares interest to the lowest-cost offer.

Run the following commands from the repository root with Node.js 18+, SQLite 3.25+ and Python 3 respectively. The site itself needs only a browser.

```sh
node test.js
python3 verify.py
sqlite3 -header -column :memory: < audit.sql
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [the portfolio](http://127.0.0.1:8080/) or [the calculator in Spanish](http://127.0.0.1:8080/loans/?lang=es). The [tests](test.js) cover zero interest, equal rates, negative returns, multiple terms and reconciliation of monthly payments to principal plus interest.

For an Excel cross-check, use `=-PMT(7.54%/12,60,30000)` for the monthly payment. Multiply the unrounded result by 60 and subtract 30000 to obtain total interest. Export CSV includes month zero, the monthly series and the input assumptions. In the investment views the chart and CSV deduct outstanding principal.

[verify.py](verify.py) reads the stored Excel results, runs the SQL query in memory and calls the same JavaScript model as the website. It checks every rate band and survey row against the dated data. It does not recalculate edited spreadsheets or fetch new observations. The SQL and workbook supply independent calculation methods. The web research page uses the same input data to keep the examples comparable.

## En español

El análisis compara dos tasas para un préstamo de $30,000 a 60 meses. Pasar de 7.54% a 11% aumenta el costo total en **$3,033.83**. La primera tasa es una referencia histórica de agosto de 2026 y la segunda es un supuesto. Para comparar el pago de contado con el crédito, el modelo conserva el mismo presupuesto mensual y distingue el costo de compra del saldo final de la inversión. Los rendimientos son hipotéticos.

En la [sección de crédito](http://127.0.0.1:8080/research/?lang=es) puedes comparar cinco rangos de puntaje y revisar cómo cambia el porcentaje de personas con saldo pendiente según la población analizada. Para revisar los cálculos en Excel, descarga el libro, edita las celdas amarillas en Inputs y revisa las nueve comprobaciones de Audit.

## Project notes

The static website lives in `dist/`. It has no build step, tracking scripts, API keys or customer records. The homepage passes its example interest rate and language to the calculator in the URL. Detailed calculator entries stay in browser memory unless the user exports a CSV. No employer datasets are included.

AI assisted with implementation, translation and test generation. The SQL calculation provides an independently reproducible check of the benchmark example.

## Release checks

Run `node test.js && python3 verify.py` before release. Serve only `dist/` from the site root. Check the portfolio, calculator and research pages in both languages, test the CSV and Excel downloads and confirm the evidence links. For a dataset revision, update source dates, scenario defaults, the Excel file, SQL reference, explanatory copy and regression expectations in the same change. Inspect any difference before publishing.
