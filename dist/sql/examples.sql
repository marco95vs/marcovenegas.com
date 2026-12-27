-- Run using analysis.py. The comment markers identify fixed examples on the site.
-- @home
SELECT count(DISTINCT zip) AS matched_zips
FROM housing_observation
WHERE metric='sale'
  AND zip IN (SELECT zip FROM unit_rent WHERE bedrooms=2);

-- @pay
WITH market AS (
 SELECT region, median,
        max(CASE WHEN region='US' THEN median END)
          OVER (PARTITION BY soc) AS national
 FROM wage
 WHERE soc='13-1111'
)
SELECT median, median - national AS gap
FROM market
WHERE region='San Diego-Chula Vista-Carlsbad, CA';

-- @housing
WITH RECURSIVE paths(yr,house,fund) AS (
 SELECT 0, usd, 0.20*usd FROM housing_observation
 WHERE zip='92101' AND metric='sale'
 UNION ALL
 SELECT yr+1, house*1.03, fund*1.04
 FROM paths WHERE yr<30
)
SELECT round(house), round(fund) FROM paths WHERE yr=30;

-- @commute
WITH miles AS (
 SELECT category, combined,
        CASE WHEN category='ev' THEN 33.7*kwh ELSE gallon END AS price
 FROM fleet CROSS JOIN energy
 WHERE yr=2025 AND scenario='SD utility average'
 AND model IN ('Toyota RAV4 LE AWD','Toyota RAV4 Hybrid AWD')
)
SELECT round(max(10000*price/combined)-min(10000*price/combined),2)
FROM miles HAVING count(*)=2;

-- @loans
WITH RECURSIVE payments(month,balance,fees) AS (
 VALUES(0,30000.0,0.0)
 UNION ALL
 SELECT month+1, max(0,balance*(1+.0754/12)-700),
        fees+balance*.0754/12
 FROM payments WHERE balance>0 AND month<60
)
SELECT max(month), round(max(fees),2) FROM payments;

-- @research
WITH cost AS (
 SELECT floor_score, 30000*(new_apr/1200) /
        (1-exp(-60*ln(1+new_apr/1200))) AS pmt
 FROM credit_band
)
SELECT round(60*(max(pmt)-min(pmt)),2) FROM cost;

-- @stocks
SELECT round(min(drawdown_pct),2)
FROM year_end_drawdown WHERE symbol='SP500';

-- @lab
WITH budget(raise_amount,tax,more_rent,travel)
 AS (VALUES(5000,.30,200,50))
SELECT round(raise_amount*(1-tax)/12-more_rent-travel,2)
FROM budget;

-- @nursing
SELECT median, us_median, gap_usd
FROM wage_benchmarks
WHERE soc = '29-1141'
  AND region = 'San Diego-Chula Vista-Carlsbad, CA';

-- @coverage
SELECT COUNT(DISTINCT soc), COUNT(*)
FROM wage_benchmarks;

-- @trace
SELECT source_url
FROM wage_benchmarks
WHERE soc = '15-1252' AND region = 'CA';

-- @range
SELECT p25, median, p75
FROM wage_benchmarks
WHERE soc = '53-3032'
  AND region = 'San Diego-Chula Vista-Carlsbad, CA';

-- @icu
SELECT COUNT(*), COUNT(DISTINCT soc), MAX(median)
FROM san_diego_jobs
WHERE profession='29-1141' AND option_number IN (1,2);

-- @analysts
SELECT COUNT(*), COUNT(DISTINCT soc)
FROM san_diego_jobs
WHERE profession='analyst';

-- @state
SELECT annual_tax, state_average
FROM relocation WHERE st='CA';

-- @move
SELECT a.annual_tax-b.annual_tax,
       (a.annual_tax-b.annual_tax)/12.0
FROM relocation a CROSS JOIN relocation b
WHERE a.st='CA' AND b.st='TX';

-- @indexrate
SELECT 100*(exp(avg(ln(1+pct/100.0)))-1)
FROM annual_return
WHERE symbol='SP500' AND yr BETWEEN 1996 AND 2025
HAVING COUNT(*)=30;

-- @cards
SELECT card_owners, among_owners,
       round(card_owners*among_owners/100.0), among_adults
FROM card_survey WHERE population='US';
