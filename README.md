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

## Reproduce the results

The [browser model](dist/model.js) calculates the payment using the annuity formula, then rolls the balance forward monthly. The [SQL check](audit.sql) uses a separate approach. It discounts a dollar at each payment date, sums those present values and divides the principal by the sum. A window function then compares interest to the lowest-cost offer.

Run the following commands from the repository root with Node.js 18+, SQLite 3.25+ and Python 3 respectively. The site itself needs only a browser.

```sh
node test.js
sqlite3 -header -column :memory: < audit.sql
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [the portfolio](http://127.0.0.1:8080/) or [the calculator in Spanish](http://127.0.0.1:8080/loans/?lang=es). The [tests](test.js) cover zero interest, equal rates, negative returns, multiple terms and reconciliation of monthly payments to principal plus interest.

For an Excel cross-check, use `=-PMT(7.54%/12,60,30000)` for the monthly payment. Multiply the unrounded result by 60 and subtract 30000 to obtain total interest. Export CSV includes month zero, the monthly series and the input assumptions. In the investment views the chart and CSV deduct outstanding principal.

## En español

El análisis compara dos tasas para un préstamo de $30,000 a 60 meses. Pasar de 7.54% a 11% aumenta el costo total en **$3,033.83**. La primera tasa es una referencia histórica de agosto de 2026 y la segunda es un supuesto. Para comparar el pago de contado con el crédito, el modelo conserva el mismo presupuesto mensual y distingue el costo de compra del saldo final de la inversión. Los rendimientos son hipotéticos.

## Project notes

The static website lives in `dist/`. It has no build step, tracking scripts, API keys or customer records. The homepage passes its example interest rate and language to the calculator in the URL. Detailed calculator entries stay in browser memory unless the user exports a CSV. No employer datasets are included.

AI assisted with implementation, translation and test generation. The SQL calculation provides an independently reproducible check of the benchmark example.
