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
