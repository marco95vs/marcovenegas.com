# Marco Venegas · Consumer finance analytics

[Open the website](https://marcovenegas.com/) · [Versión en español](https://marcovenegas.com/?lang=es) · [Analyst profile](https://marcovenegas.com/profile/)

**[Explore 18 SQL queries and results](https://marcovenegas.com/sql/)** · [Specialty mapping](dist/sql/specialties.sql) · [State comparison](dist/sql/relocation.sql) · [Wage joins and quality checks](dist/sql/wages.sql) · [Case studies](dist/sql/decision_cases.sql) · [Source queries](dist/sql/examples.sql) · [All SQL files](dist/sql/)

How far can a lower energy rate or a better loan offer move a household budget? This bilingual project turns public data into interactive comparisons. The models can be audited in JavaScript, SQL, Python and Excel. All user calculations run in the browser.

| Try it | Key question | Evidence |
| --- | --- | --- |
| [Pay](https://marcovenegas.com/pay/) | How does an offer compare with the middle half of a profession? | [Wage data](dist/pay/wages.json), [selection rules](dist/metrics.js), [SQL](dist/sql/examples.sql) |
| [Commute](https://marcovenegas.com/commute/) | At what charging price would a hybrid cost less to drive? | [Inputs and sources](dist/commute/data.json), [cost model](dist/commute/model.js), [tests](test.js) |
| [Rent or buy](https://marcovenegas.com/housing/) | What monthly rent makes buying and renting break even? | [ZIP evidence](dist/housing/paired.csv), [cash flows](dist/housing/model.js), [tests](test.js) |
| [Loans](https://marcovenegas.com/loans/) | How much does the rate change total interest? | [SQL reconciliation](audit.sql), [amortization](dist/model.js), [Excel checks](verify.py) |
| [Credit](https://marcovenegas.com/research/) | How do score bands and survey denominators affect the comparison? | [Source data](dist/research/benchmarks.json), [Excel download](https://marcovenegas.com/research/#files) |
| [Stocks](https://marcovenegas.com/stocks/) | How did a lump sum grow over 1–100 calendar years? | [Returns](dist/stocks/returns.json), [compounding](dist/stocks/model.js), [SQL](dist/sql/portfolio.sql) |
| [Scenarios](https://marcovenegas.com/lab/) | How much of a raise survives a move? What is the cost of waiting? | [Four models](dist/lab/model.js), [SQL comparison](dist/sql/decision_cases.sql) |

**Start here** · [When does buying beat renting?](https://marcovenegas.com/housing/) · [See a San Diego nursing salary comparison](https://marcovenegas.com/pay/#s?zip=92101&job=29-1141)

## A decision in 60 seconds

At ZIP 92101, would you buy a $694,642 home or rent for $4,090 including utilities? With the example 7.21% fixed loan, 20% down, 3% home growth and 4% investment return, the buyer first catches up at year 10. At year seven the renter leads by $23,282. By year 30 the buyer leads by $1,014,826. Shortening the stay changes the decision. Match the properties and check actual HOA dues, insurance and assessments before relying on a result.

| Year 30, nominal USD | Amount |
| --- | ---: |
| Market value before sale | $1,686,078 |
| Sale proceeds after 5% costs and remaining loan | $1,601,775 |
| Down payment alone compounded today | $450,600 |
| Buyer including side investments | $1,903,897 |
| Renter including the initial cash and monthly savings | $889,070 |

The first three rows isolate different assets. Only the last two compare equal budgets. Break-even is the first nonnegative end-of-year difference in the first 30 years. A lead can reverse. The monthly income shares use gross household income. Time to save rounds up to the next whole month and ignores interest, closing costs and price changes. Sensitivity changes one input at a time by one percentage point or five years within the allowed bounds.

[Regional price history](dist/housing/history.js) records cumulative Q2 2016 to Q2 2026 FHFA HPI changes as reported by [ZIP Appreciation](https://zipappreciation.com/zip/921) for 109 prefixes, 50 states, DC and the US. Each prefix builds its own source URL and each state entry includes the source prefix. Annualize with (1 + total change) raised to one tenth, minus one. Use the matching ZIP3 in the same state or the state series. The default assumption stays at 3% until edited. Extrapolating a past decade is a hypothetical sensitivity test. It cannot predict a parcel's resale price.

### What if you invest the monthly savings?

In the [92101 example](https://marcovenegas.com/housing/#s?zip=92101&market=sp), the first rent bill with utilities and insurance is $4,110. Owning costs $5,579 including the mortgage and other bills. The renter can invest $1,469 that first month, plus the $159,768 that the buyer needs upfront. As bills change, the household with lower costs invests the monthly difference. Both use the same budget.

| After 30 years, in nominal dollars | Steady 4% | S&P 500 example |
| --- | ---: | ---: |
| Renter’s investments | $889,070 | $4,527,437 |
| Buyer’s net sale proceeds and investments | $1,903,897 | $2,174,642 |
| Starting monthly rent at a tie, including utilities, before insurance | $3,072 | $4,834 |
| Monthly mortgage payment at a tie, principal and interest only | $5,257 | $2,762 |

Each threshold holds the other bill fixed. For the mortgage threshold, the model varies the annual interest rate from 0% to 50% by bisection and recalculates the amortization, mortgage insurance, investments and payoff at sale. Mortgage insurance can change in whole months, so the boundary is approximate. A cash purchase has no loan threshold.

The S&P 500 example uses [calendar-year total returns with dividends](https://www.slickcharts.com/sp500/returns) in order, starting in 1996 and ending in 2025 for a 30-year stay. Shorter stays use the same start. The monthly growth factor is the twelfth root of each year's growth factor. Deposits arrive at month-end. This preserves annual changes while smoothing movements within each year. The housing bills are scenarios with today’s inputs. The calculation does not reconstruct historical home prices or forecast investment returns. Investment taxes, fees and home repairs are excluded.

In that replay, the renter invests $137,504 of monthly savings over 168 months. Those deposits alone grow to $1,457,801. The rest comes from investing the upfront cash. The buyer also gets to invest once renting becomes more expensive. The CSV separates the deposits, growth, net sale and balances. The [regression tests](test.js) also check a constant 10.35% annualized rate to show why a single average produces a different answer when cash flows change.

## Pay report and geographic limits

The [profession menu](dist/pay/catalog.json) has 143 entries, including common aliases and job families, with 228 selection paths into 132 distinct published occupations. [SQL](dist/sql/specialties.sql) checks each mapping against an official occupation code and ranks metro, state and US fallbacks. Business analyst can use the [management analyst](https://www.onetonline.org/link/summary/13-1111.00) benchmark. Select a specialty according to the duties. The [critical care table](https://www.onetonline.org/link/localwages/29-1141.03) reports wages for registered nurses as a group. ICU and ER share that measure. No specialty premium is inferred.

### Pay after taxes

The [model](dist/pay/taxes.js) reads a dated [2026 rate snapshot with source URLs](dist/pay/tax.json). It assumes one full-year, single, under-65 employee without dependents who lives and works in the same state. The [federal schedule](https://www.irs.gov/pub/irs-pdf/f1040es.pdf), $16,100 standard deduction and employee [Social Security and Medicare](https://www.irs.gov/publications/p15) apply to wage income. The [state table](https://taxfoundation.org/data/all/state/state-income-tax-rates-2026/) is a baseline with selected updates documented in the JSON, including California FTB rates and CA SDI. State allowances are simplified. Most credits, benefit deductions, phaseouts, recapture rules, local levies and other disability or leave contributions are omitted. This planning example is not a filing or withholding calculation.

The [relocation query](dist/sql/relocation.sql) uses LEAD to bound individual tax bands, a left join to keep states without a wage tax, and an unweighted mean across the 50 states at identical gross pay. DC is a separate choice. At $100,000, the California to Texas comparison isolates state income tax. Local income tax requires confirmation outside California. New York City and Philadelphia resident examples use published rates, with Philadelphia split equally across half-years. Visitors can enter an effective local rate or leave the tax unknown. A ZIP alone cannot prove residency or work jurisdiction. The site excludes unknown local tax from take-home estimates and labels it.


[Pay by profession](https://marcovenegas.com/pay/) · [Salarios en español](https://marcovenegas.com/pay/?lang=es) · [National and local percentiles](dist/pay/wages.json)

The extract includes 132 occupations and 5,123 distinct occupation and geography rows. [BLS May 2025 OEWS](https://www.bls.gov/oes/2025/may/oes_tec.htm) annual wage percentiles come from [O*NET local wages](https://www.onetonline.org/link/localwages/13-1111.00?st=CA). The source template uses the SOC code and state. The middle half runs from P25 to P75. Exact means are unavailable in these extracts. Missing or top-coded metro observations are excluded. For ZIPs mapped to a metro, the state and principal city select an approximate wage area. Otherwise use the state or US value, labeled at the point of comparison. Coverage varies by occupation. The occupation is a proxy selected by job duties. RN estimates include different specialties. Regular wages can include incentives, and exclude overtime and premium pay.

[Q3 2026 age groups](https://www.bls.gov/news.release/wkyeng.t03.htm) and [2025 educational attainment](https://www.bls.gov/emp/tables/unemployment-earnings-education.htm) report separate national weekly medians for full-time workers. Education applies to ages 25+ and excludes October 2025. These distributions are never combined into an individual offer recommendation. The home report divides a partial annualized rent and commute budget by gross annual wages. The occupation link excludes pay, local tax settings and education. Other tools include user-entered financial inputs in a URL fragment only when the visitor chooses to share.

## Additional measures

- Each [SQL example](dist/sql/examples.sql) runs in SQLite against public observations or labeled fixed inputs. The [paired results](dist/sql/examples.json) are built by release.py and recomputed by analysis.py. Every interactive tool displays a query beside its result, separate from live edits.
- The commute tool filters by model year, alphabetical make and model. Annual energy divided by annual miles gives cost per mile. Simple payback divides the user-entered premium by annual energy savings against the gas option. No positive savings means no payback for a positive premium. Energy sensitivity uses ±20%. Ownership costs beyond energy are excluded.
- Extra loan principal is paid monthly with the installment. Interest accrues on the outstanding balance. The final payment is capped at the remaining payoff. The credit tool compares interest across national APR bands and computes total reported balances divided by limits. [CFPB utilization guidance](https://www.consumerfinance.gov/ask-cfpb/how-do-i-get-and-keep-a-good-credit-score-en-318/) is a reference.
- [US CPI-U, all items, unadjusted](https://fred.stlouisfed.org/series/CPIAUCNS) December levels for 1925–2025 deflate total growth before annualization. The annual drawdown uses each closing balance divided by the highest prior balance including initial capital, minus one. Recovery counts from the deepest low to the first year-end back at that peak. This frequency can miss deeper intrayear declines.

## SQL portfolio

Start with [registered nurse pay in San Diego](https://marcovenegas.com/sql/#nursing). The public [O*NET table](https://www.onetonline.org/link/localwages/29-1141.00?st=CA) reports annual May 2025 BLS wages. [The loader](analysis.py) reads saved observations, preserves their occupation codes and source URLs and builds a local SQLite database. [The SQL views](dist/sql/wages.sql) join the geographic rows to a single US row per occupation, compute gaps and flag lost or inconsistent observations. No web requests or user answers enter the SQL database.

```sql
SELECT name_en, region, median, us_median, gap_usd, source_url
FROM wage_benchmarks
WHERE soc = '29-1141' AND region = 'San Diego-Chula Vista-Carlsbad, CA';
```

| Local annual median | US annual median | Difference |
| ---: | ---: | ---: |
| $139,520 | $97,550 | +$41,970 |

Run `python3 analysis.py` to verify all 18 worked examples and the wage audit. The extract includes 132 US, 1,034 state-level and 3,957 metro observations across 38 metro labels. The same occupation can appear in multiple markets. All 132 have national and California rows. San Diego has 128. Other states and cities have varying coverage. The US figure is repeated on O*NET state pages, so its citation uses California. The [SQL import](dist/sql/wages.sql) reads nested JSON using `json_each`. Of 5,135 input rows, 12 repeated identical observations from cross-state metro tables. Only identical observations are collapsed. A conflicting value for the same key stops the import. To run just this part without Python, open the SQLite command line from the project root and paste the following.

```sql
CREATE TEMP TABLE raw_wages(doc TEXT NOT NULL CHECK(json_valid(doc)));
INSERT INTO raw_wages SELECT CAST(readfile('dist/pay/wages.json') AS TEXT);
.read dist/sql/wages.sql
SELECT * FROM wage_coverage;
SELECT * FROM wage_exceptions;
```

The [profession and specialty menu](dist/pay/catalog.json) supports both languages. Related occupations can have different job duties. A specialty label never changes the underlying BLS figure.

The homepage asks for a US ZIP and offers optional profession and specialty menus. Shared links omit education, local tax settings and personal pay.


[Read the queries](dist/sql/portfolio.sql) · [Inspect the Python loader](analysis.py) · [See the loan audit](audit.sql)

Run `python3 analysis.py` with Python 3, SQLite 3.38+ with JSON support and Node.js 18+. The loader uses the standard library and the site's ZIP decoder to create an in-memory database. The examples run offline using the same public observations the calculators use. Each view answers a separate business question.

| Question | Technique | Finding in this snapshot |
| --- | --- | --- |
| Can we estimate housing costs outside the observed ZIPs? | Partition by state, prefix and metric. Use row numbers to select the middle observation or average the middle pair. Left joins count uncovered ZIPs. | For prefix 921, 74 two-bedroom rent benchmarks give a median of $2,820. Separately, 32 sales medians yield $944,264. |
| When does an EV lose its energy cost advantage? | Compute gallons and kWh, cross join to three pricing scenarios and rank with DENSE_RANK. | For 15 city and 25 highway miles over 250 days, the Model Y costs $24.12 less than the hybrid per year at the SD utility average. Above $0.4642/kWh the hybrid wins. |
| Which securities have comparable histories? | Restrict dates, check completeness with HAVING and compound using EXP and AVG of log growth. Join to the index to express the gap in percentage points. | Apple returned 27.62% annualized for 2016–25 vs. 14.82% for the S&P 500. Two of Apple's ten years were negative. |

### Six follow-up questions

[Read the six additional views](dist/sql/decision_cases.sql). All figures use the December 26, 2026 snapshot and the selected sample. Avoid population estimates from these convenience samples.

1. **Bedroom upgrade.** Pair one- and two-bedroom schedules within each ZIP before taking the median of their differences. The monthly difference is $490 in 921 (74 ZIPs), $255 in 606 (48) and $270 in 770 (46).
2. **Route mix.** Rank vehicles within category, year and driving pattern. At the selected prices the 2026 Prius leads the sampled hybrids in city driving. The Elantra Hybrid Blue takes first place on the highway.
3. **Rolling decades.** Compound only ten consecutive observations and join on the same ending year. Apple’s annualized growth drops from 30.49% for 2012–21 to 23.04% for 2013–22.
4. **Drawdown.** Track year-end wealth relative to its running high, including the initial dollar. The broad US index series ended 1932 about 64% below its prior peak. Daily lows are outside this dataset.
5. **Raise vs. rent.** At 30% marginal tax and $50 in added monthly commuting, a $5,000 raise can fund $241.67 more rent per month. That covers the second bedroom in 266 of 666 sampled Texas ZIPs.
6. **Data integrity.** A union of exceptions tests missing sizes, rent conflicts, return gaps and implausible ratings. The current run returns zero rows. This checks consistency, not completeness of source reporting.

Try changing the street/highway mix in the `trip` CTE or querying `area_benchmarks` for another prefix. To explore all the views interactively, run `python3 -i analysis.py` then `db = build()` and `db.execute("SELECT * FROM housing_coverage").fetchall()`.

## Historical returns

[Compare investments](https://marcovenegas.com/stocks/) · [Comparar inversiones](https://marcovenegas.com/stocks/?lang=es)

The page compares 92 series including stocks, funds, a gold trust and the S&P 500. Select 1, 3, 5, 10, 15, 20, 25, 30, 40, 50, 60, 75 or 100 complete years and an end year through 2025. The earliest observations are for the S&P Composite predecessor beginning in 1926. The modern S&P 500 began in 1957. Each [row](dist/stocks/returns.json) includes a source URL, first year and ordered nominal calendar-year returns with reinvested dividends. [Slickcharts](https://www.slickcharts.com/sp500/returns) supplies index total returns and [Total Real Returns](https://totalrealreturns.com/n/SPY) supplies stock and ETF data. The index is a reference. Rounded annual observations can produce small differences from daily data. No extra deposits, trading fees, personal taxes or inflation adjustments. Current company selection introduces survivorship bias.

Compound growth multiplies all annual factors, takes the nth root and subtracts one. Arithmetic returns sum the percentages and divide by n. A gain of 50% followed by a loss of 50% averages zero but reduces $100 to $75. The chart uses year-end observations and cannot measure intrayear drawdowns. The CSV includes the 668 complete symbol-period pairs for a 2025 end date, source links, ending values, averages, worst year and number of negative years. Incomplete years and shorter histories are excluded.

## Rent or buy for seven years?

[Run the seven-year comparison](https://marcovenegas.com/housing/#s?zip=92101&years=7) · [Versión en español](https://marcovenegas.com/housing/?lang=es) · [Download the paired ZIP data](https://marcovenegas.com/housing/paired.csv)

**Question.** What rent would leave the same ending balance as buying, making the payments and selling after seven years? ZIP 92101 is a worked example. The housing types differ across sources, so replace both inputs with comparable properties before interpreting a result.

| Measure in USD | Rent | Buy |
| --- | ---: | ---: |
| Starting cash allocated | 159,767.66 invested | 159,767.66 down and closing |
| Monthly outlay in month one | 4,110.00 | 5,578.75 |
| Balance at year seven | 326,736.70 invested | 303,455.03 after sale |

Under these assumptions renting ends ahead by **$23,281.67**. The difference closes at **$4,311.42 per month** in starting rent including utilities, before renters insurance. Try changing the expected return to zero or shortening the stay. This is a sensitivity analysis. It does not predict investment or real estate performance.

### ZIP resolution and fallback quality

The site recognizes 41,689 five-digit entries and 907 unambiguous three-digit prefixes. Prefixes 063, 205, 739 and 834 span state boundaries in this crosswalk, so they need five digits. A prefix gets a metro energy rate only if every ZIP in that group maps to the same metro. Otherwise it uses the state rate.

For housing, each input uses an exact observation where possible, then an equally weighted median of at least three observations from the same state and prefix. This gives a regional rent proxy to another 5,950 ZIPs and a regional price proxy to 248. The remaining 28,482 rent and 41,301 price defaults use older state medians. [State Housing Atlas](https://ca.statehousingatlas.com/) provides 2020–24 ACS gross rent across unit sizes. [World Population Review](https://worldpopulationreview.com/state-rankings/housing-costs-by-state) lists 2024 home values. Owner-occupied home value and sale price measure different populations. These broad estimates are starting points. Check a comparable listing or enter a quote. The export records each tier and the ZIP sample size. HOA dues are never inferred from neighboring addresses.

The [map](dist/map.json) uses 156 selectable representative city ZIPs and a generalized dot pattern derived from the postal data. Alaska and Hawaii are insets. Selecting the nearest marker chooses its example ZIP. Use the list for keyboard access or enter the actual ZIP for an address. The nationwide historical market comparison is independent of location.

The [first](dist/housing/rents0.json) and [second](dist/housing/rents1.json) extracts hold five FY 2027 rent amounts per ZIP from studio to four bedrooms across 6,944 ZIPs. Keys identify the public source tables, with space-delimited ZIPs grouped by identical schedules. The source is a third-party transcription of HUD benchmarks. We omitted six conflicting schedules and four ZIPs outside the crosswalk. The join verifies that the two-bedroom amount agrees on overlap. Only five-digit matches receive bedroom buttons.

### Source and assumption register

The [data file](dist/housing/data.json) includes dated observations, definitions, and source URLs. The [CSV](dist/housing/paired.csv) joins by five-character ZIP. Import it into Power Query with ZIP set to text to preserve leading zeros. The extract contains 140 matched ZIPs out of 7,257 with rental data. This is a convenience sample with extensive San Diego coverage. It cannot represent the national market. Blank HOA fields mean no benchmark.

| Input | Example | Coverage and interpretation |
| --- | ---: | --- |
| Gross rent | $4,090/mo | [HUD FY 2027](https://www.huduser.gov/portal/datasets/fmr/smallarea/index.html) two-bedroom Small Area Fair Market Rent, including ordinary tenant-paid utilities. [ZIP reference](https://section8rentlimits.com/zip/92101/). This is a program benchmark, distinct from current listings. |
| Purchase price | $694,642 | [Redfin 92101](https://www.redfin.com/zipcode/92101/housing-market), median sale across all home types, three months through November 2026. |
| HOA | $899/mo | [HOA Fees](https://www.hoa-fees.com/hoa-fees/san-diego-ca), 361 reporting homes in 92101. Snapshot December 26, 2026. Median among fee-paying properties in 30 San Diego ZIPs. Missing amounts start at a flagged $0. |
| Property tax | 1% | [California base](https://www.sdttc.com/content/ttc/en/tax-collection/secured-property-taxes.html) on purchase price, before additional levies. Outside California the proxy is the [2024 mean state effective rate](https://taxfoundation.org/wp-content/uploads/2026/05/TaxFoundation_FactsFigures26-5-28.pdf#page=48) for owner-occupied homes. Replace with parcel-specific amounts. |
| Financing | 20% down, 7.21% | [Freddie Mac PMMS](https://www.freddiemac.com/pmms) national 30-year fixed average on December 24, 2026. Down payment and term are editable examples. |
| Insurance and services | $125 owner, $20 renter, $200 owner utilities | Monthly examples only. Replace with actual bills. See [California insurance survey](https://www.insurance.ca.gov/01-consumers/105-type/9-compare-prem/) and [SDG&E electricity context, p. 15](https://www.publicadvocates.cpuc.ca.gov/-/media/cal-advocates-website/files/press-room/reports-and-analyses/261112-public-advocates-office-q3-2026-electric-rates-report.pdf#page=15). Exclude any expenses covered by dues. |
| Other costs | 3% to buy, 5% to sell, repairs excluded, 0.5% PMI | Editable scenarios. [CFPB closing costs](https://www.consumerfinance.gov/owning-a-home/prepare/determine-your-down-payment/), [Fannie Mae maintenance](https://yourhome.fanniemae.com/own/how-build-your-maintenance-and-repair-budget), [PMI cancellation](https://www.consumerfinance.gov/ask-cfpb/when-can-i-remove-private-mortgage-insurance-pmi-from-my-loan-en-202/). Seller expenses, PMI and growth figures are hypothetical. |

### Method

1. Both paths receive the same starting cash and monthly budget. Renters invest the buyer's down payment and closing costs at the start. Whoever spends less invests the difference at month-end. The example uses an effective annual return of 4%, converted to a monthly factor using the twelfth root.
2. The [model](dist/housing/model.js) applies fixed mortgage payments with a nominal annual rate divided by 12. Initial property tax uses the purchase price. Operating expenses and renters insurance rise 2% per year. Gross rent and home value each grow 3% per year. Maintenance and repairs are excluded, which favors buying. The PMI scenario assumes successful cancellation when opening principal reaches 80% of the purchase price. Actual eligibility varies.
3. At each year-end, subtract remaining debt and selling expenses from the assumed sale price and add the owner's investments. Compare that sum to the renter's invested balance. Principal reduces the outstanding debt once. Both investments are valued before tax. Rental security deposits, moving expenses, deductions, refinancing, liquidity constraints and unexpected repairs are outside the model.
4. To solve for break-even rent, accumulate one extra dollar of starting rent, increased once a year with gross rent, at the same monthly investment factor. Subtract the signed owner advantage divided by this accumulated weight from the entered gross rent. The result holds even when the cheaper path changes. The CSV floors negative rent thresholds at zero. The [tests](test.js) rerun the model at the computed threshold and check equality across multiple holding periods and returns.



## Gas, hybrid or electric for 10,000 miles?

The San Diego example uses 40 miles round trip, five days a week and 50 weeks per year. Keeping miles fixed isolates the effect of energy prices and efficiency. The default models are 2025 crossovers. The comparison uses EPA combined ratings and the following dated price assumptions.

| Model | Efficiency | Driving day | Week | Average month | Year |
| --- | ---: | ---: | ---: | ---: | ---: |
| Toyota RAV4 LE AWD | 30 MPG | $7.07 | $35.37 | $147.38 | $1,768.53 |
| Toyota RAV4 Hybrid AWD | 39 MPG | $5.44 | $27.21 | $113.37 | $1,360.41 |
| Tesla Model Y Long Range AWD | 117 MPGe | $5.25 | $26.27 | $109.45 | $1,313.44 |

The EV saves about **$47 per year** against the hybrid at $0.456/kWh. The crossover is **$0.4723/kWh**. A different charging plan could reverse their ranking. This narrow margin is a reason to check the actual tariff before choosing a vehicle. The example excludes purchase price, depreciation, maintenance, insurance and financing.

### Reproduce or challenge the result

- [AAA](https://gasprices.aaa.com/?state=CA) reported San Diego regular gasoline at $5.3056 per gallon on December 26, 2026. The [California Public Advocates Office](https://www.publicadvocates.cpuc.ca.gov/-/media/cal-advocates-website/files/press-room/reports-and-analyses/261112-public-advocates-office-q3-2026-electric-rates-report.pdf#page=8) reported the SDG&E residential average for Q3 2026. The exact retail rate depends on usage, time and plan.
- ZIP lookup uses a local US subset of [zipcodes 8.0.0](https://github.com/davglass/zipcodes). The [compressed crosswalk and BSD notice](dist/commute/zips.json) cover 41,689 ZIP entries. Postal city and state determine selected metro matches. This is an approximation of metro coverage, with no claim of precise utility boundaries or pump-level prices. Unmatched ZIPs can use manual prices.
- Gas defaults are 31 California areas from AAA, 17 other metros from [BLS via FRED](https://fred.stlouisfed.org/release/tables?eid=815829&rid=454) for November 2026 and [state averages](https://gasprices.aaa.com/state-gas-price-averages/) elsewhere. Electricity uses the San Diego utility benchmark or [EIA October 2026 residential state prices](https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_6_a). State prices are converted from cents to dollars. The estimates mix reporting periods, so they are a scenario, not a current quote. Source pages can change.
- For split routes, calculate city miles divided by city MPG plus highway miles divided by highway MPG. For EVs, use MPGe and multiply the result by 33.7. [EPA](https://www.epa.gov/greenvehicles/fuel-economy-and-ev-range-testing) includes Level 2 charging losses. There are 604 model-year and trim combinations. [Six more model years](dist/commute/years.json) add 544 selections from the 2020–24 and 2026 EPA guides, each linked by year. The 60 model-year 2025 choices comprise 22 gasoline cars, 21 hybrids and 17 EVs. Each links to an EPA vehicle record or the [2025 Fuel Economy Guide](https://www.fueleconomy.gov/feg/pdfs/guides/FEG2025.pdf) by model and trim. Guide keys are local identifiers. Five years of nominal energy savings give a simple upper bound for an extra purchase cost if prices and driving stay fixed.
- The break-even electricity price equals hybrid fuel cost divided by EV wall kWh for the same trip. A month is annual spending divided by 12. Use **Download CSV** to examine costs, energy volumes, model IDs, assumptions and source links.
- Tests exercise every ZIP entry and vehicle, city-only and highway-only trips, a zero-cost charge, invalid inputs and break-even equality. Data snapshots are reviewed manually and versioned with the analysis.

## What a higher loan rate costs

A **$50.56 difference per month** can look small next to a $30,000 purchase. Over 60 months the higher rate adds **$3,033.83** in interest. The example keeps the term constant so that stretching the loan cannot disguise a higher cost.

| Scenario | Nominal annual rate | Monthly payment | Total interest | Total paid |
| --- | ---: | ---: | ---: | ---: |
| Historical benchmark | 7.54% | $601.71 | $6,102.53 | $36,102.53 |
| Hypothetical offer | 11.00% | $652.27 | $9,136.36 | $39,136.36 |

The [Board of Governors' G.19 series via FRED](https://fred.stlouisfed.org/series/RIFLPBCIANM60NM) reports 7.54% for 60-month new-auto loans at US commercial banks in August 2026. The benchmark is a dated observation. The comparison rate and principal are examples. The study makes no prediction of a lender's offer or an individual's credit score.

## Three views of the same decision

- **Compare rates** holds principal and term constant. The chart accumulates monthly interest charges.
- **[Cash vs. financing](https://marcovenegas.com/loans/#cash)** starts with $30,000 and a monthly budget of $601.71 for five years. Pay cash for the car and invest $601.71 at each month-end. Or invest $30,000 on day one and send each monthly payment to the lender. With a 7.54% loan and an assumed 5% nominal annual return, the projected balances are $40,919.86 and $38,500.76. The $2,419.10 difference is the estimated investment advantage of paying cash. The purchase costs are $30,000 and $36,102.53. Both paths end with the same asset.
- **Debt vs. investing** applies that same budget comparison to an existing fixed-payment debt. If loan and investment rates are equal, the modeled net balances match every month.

Annual rates are divided by 12. Payments are fixed and occur at month-end. The model carries full precision before display, so multiplying rounded payments can produce cent-level differences. Returns may be negative. The examples exclude fees, taxes, variable returns, liquidity constraints and changes in asset value. Educational use only.

## Credit research

**Auto loans.** The default comparison now spans 300–500 and 781–850. For a $30,000 new auto loan over five years, 16.11% versus 4.41% changes total interest by $10,393.95. For a second example, a $30,000 new-car loan over 60 months, using the average APR for the 601–660 band (9.71%) instead of 661–780 (6.15%) adds **$3,063.61** in modeled interest. The [Experian Q2 2026 table](https://www.experian.com/blogs/ask-experian/average-car-loan-interest-rates-by-credit-score/) uses VantageScore 4.0. The model uses APR as a proxy for a fixed loan rate. Holding principal and term constant isolates the rate difference. The observed groups can also differ in loan terms, underwriting and borrower mix. The result cannot predict the effect of changing one person's score.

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

Run the following commands from the repository root with Node.js 18+, SQLite 3.38+ with JSON support and Python 3 respectively. The site itself needs only a browser.

```sh
node test.js
python3 verify.py
python3 analysis.py
python3 release.py
sqlite3 -header -column :memory: < audit.sql
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [the portfolio](http://127.0.0.1:8080/) or [the calculator in Spanish](http://127.0.0.1:8080/loans/?lang=es). The [tests](test.js) cover zero interest, equal rates, negative returns, multiple terms and reconciliation of monthly payments to principal plus interest.

For an Excel cross-check, use `=-PMT(7.54%/12,60,30000)` for the monthly payment. Multiply the unrounded result by 60 and subtract 30000 to obtain total interest. Export CSV includes month zero, the monthly series and the input assumptions. In the investment views the chart and CSV deduct outstanding principal.

[verify.py](verify.py) reads the stored Excel results, runs the SQL query in memory and calls the same JavaScript model as the website. It checks every rate band and survey row against the dated data. It does not recalculate edited spreadsheets or fetch new observations. The SQL and workbook supply independent calculation methods. The web research page uses the same input data to keep the examples comparable.

The [source archive](https://marcovenegas.com/portfolio-source.zip) includes the site, data, SQL, tests and release script. Run `python3 release.py` to regenerate the paired CSV and the archive after making changes. Serve from the root of `dist/`. The archive excludes its own output, repository metadata and hosting configuration.

### Budget scenarios and sharing

The [scenario lab](https://marcovenegas.com/lab/) uses editable examples. A raise uses an assumed combined marginal rate on the additional income. Coffee savings are per cup times monthly purchases. Car savings compare payments only and omit changes in term or resale value. Investing now and holding cash each compound for three years. For a cash home purchase the waiting household earns its savings rate and adds the difference between owner costs and rent each month. At month 36 both paths can be compared against the same house. A negative balance represents a financing gap. Rates and cash flow assumptions are illustrative.

The five answers in the [quiz](https://marcovenegas.com/lab/#quiz) stay in page memory. The copy button writes calculator inputs into the link fragment. Anyone receiving the link can read those inputs. Use hypothetical values. The website includes no tracking scripts. The [preview generator](previews.py) needs Pillow and DejaVu Sans. Running it once builds all nine social images. The release script also generates missing previews before packaging.

## En español

En [Salarios](https://marcovenegas.com/pay/?lang=es), la mediana y los percentiles provienen del BLS. La edad y los estudios dan contexto nacional por separado. En [Vivienda](https://marcovenegas.com/housing/?lang=es), el ejemplo de 92101 alcanza el equilibrio en el año 18. La comparación a 30 años distingue la inversión del enganche del escenario con presupuestos iguales.

En [Bolsa](https://marcovenegas.com/stocks/?lang=es) puedes comparar el crecimiento de una inversión y la media anual de 92 series. En [Simula](https://marcovenegas.com/lab/?lang=es) puedes estimar cuánto te queda de un aumento después de impuestos y gastos. El mapa ofrece 156 ejemplos. Hay 7,257 referencias de renta por ZIP y 140 precios de venta locales. Para otras zonas se indica cuándo se usa el prefijo o el estado. Los [casos de SQL](dist/sql/portfolio.sql) muestran el cálculo de medianas por zona, los cambios de costo según la tarifa eléctrica y el rendimiento compuesto.

En [Rentar o comprar](https://marcovenegas.com/housing/?lang=es), compara el gasto mensual y lo que te quedaría al vender. En el ejemplo de siete años para el código 92101, el punto de equilibrio es una renta inicial de **$4,311.42** con servicios, antes del seguro de inquilino. El cálculo combina una renta de dos recámaras con una mediana de venta de todo tipo de vivienda. Sustituye ambos datos por opciones comparables y agrega las cuotas, seguros y cargos reales. [Costos de traslado](https://marcovenegas.com/commute/?lang=es) permite separar ciudad y carretera y comparar los gastos de energía de tres vehículos.

El análisis compara dos tasas para un préstamo de $30,000 a 60 meses. Pasar de 7.54% a 11% aumenta el costo total en **$3,033.83**. La primera tasa es una referencia histórica de agosto de 2026 y la segunda es un supuesto. Para comparar el pago de contado con el crédito, el modelo conserva el mismo presupuesto mensual y distingue el costo de compra del saldo final de la inversión. Los rendimientos son hipotéticos.

En la [sección de crédito](https://marcovenegas.com/research/?lang=es) puedes comparar cinco rangos de puntaje y revisar cómo cambia el porcentaje de personas con saldo pendiente según la población analizada. Para revisar los cálculos en Excel, descarga el libro, edita las celdas amarillas en Inputs y revisa las nueve comprobaciones de Audit.

## Project notes

The static website lives in `dist/`. It has no build step, tracking scripts, API keys or customer records. The homepage passes its example interest rate and language to the calculator in the URL. Calculator entries stay in the browser. Choosing to export or copy a link includes the relevant inputs in a file or a shareable URL. The site uses a URL fragment to carry the selected ZIP from the welcome page to the commute and housing tools. No employer datasets are included.

AI assisted with implementation, translation and test generation. The SQL calculation provides an independently reproducible check of the benchmark example.

## Release checks

Run `node test.js && python3 verify.py && python3 analysis.py && python3 release.py` before release. Serve only `dist/` from the site root. Check the portfolio, calculator and research pages in both languages, test the CSV and Excel downloads and confirm the evidence links. For a dataset revision, update source dates, scenario defaults, the Excel file, SQL reference, explanatory copy and regression expectations in the same change. Inspect any difference before publishing.
