-- Marco Venegas | Consumer finance case studies | SQLite 3.25+
-- Run python3 analysis.py from the project root. The loader uses only the
-- public inputs shipped with this project. Views keep queries easy to inspect.

-- 1. How much housing evidence is there behind a three-digit ZIP estimate?
-- Grain: one row per state, prefix and measure. Pool only comparable measures.
-- The two middle ranks coincide for an odd count. For even counts take both.
-- A median of ZIP benchmarks gives each ZIP equal weight, not each dwelling.
CREATE VIEW area_benchmarks AS
WITH eligible AS (
    SELECT z.state, substr(o.zip,1,3) AS prefix, o.metric, o.usd, o.zip
    FROM housing_observation o
    JOIN geography z ON z.zip = o.zip
    WHERE o.usd > 0 AND o.metric IN ('rent','sale')
), ranked AS (
    SELECT *, row_number() OVER (PARTITION BY state,prefix,metric ORDER BY usd,zip) AS pos,
           count(*) OVER (PARTITION BY state,prefix,metric) AS n
    FROM eligible
)
SELECT state,prefix,metric,n AS sample_size,
       avg(CASE WHEN pos IN ((n+1)/2,(n+2)/2) THEN usd END) AS median_usd,
       min(usd) AS low_usd, max(usd) AS high_usd
FROM ranked
GROUP BY state,prefix,metric,n
HAVING n >= 3;

-- Measure coverage without counting statewide substitutions as local data.
CREATE VIEW housing_coverage AS
WITH decisions AS (
    SELECT g.zip, g.state, m.metric,
           CASE WHEN o.usd IS NOT NULL THEN 'ZIP'
                WHEN a.median_usd IS NOT NULL THEN 'Prefix'
                ELSE 'State' END AS evidence
    FROM geography g
    CROSS JOIN (SELECT 'rent' AS metric UNION ALL SELECT 'sale') m
    LEFT JOIN housing_observation o ON o.zip=g.zip AND o.metric=m.metric
    LEFT JOIN area_benchmarks a ON a.state=g.state AND a.prefix=substr(g.zip,1,3)
                               AND a.metric=m.metric
)
SELECT metric,evidence,count(*) AS zip_count,
       round(100.0*count(*)/sum(count(*)) OVER (PARTITION BY metric),2) AS pct
FROM decisions GROUP BY metric,evidence;

-- 2. At what electricity price would the EV lose its cost advantage?
-- Compare the three example vehicles, with the same city/highway route.
-- Separate price sensitivity from fuel consumption. No purchase cost included.
CREATE VIEW commute_sensitivity AS
WITH trip AS (SELECT 15.0 AS city_mi,25.0 AS highway_mi,250 AS days),
usage AS (
    SELECT category,model,days*(city_mi/city+highway_mi/highway)*
           CASE WHEN category='ev' THEN 33.7 ELSE 1 END AS units
    FROM vehicle CROSS JOIN trip WHERE is_default=1
), prices AS (
    SELECT p.scenario,u.category,u.model,u.units,
           CASE WHEN u.category='ev' THEN p.kwh ELSE p.gallon END AS unit_price,
           p.gallon*(SELECT units FROM usage WHERE category='hybrid') /
             NULLIF((SELECT units FROM usage WHERE category='ev'),0) AS crossover
    FROM energy p CROSS JOIN usage u
), totals AS (
    SELECT *, units*unit_price AS annual FROM prices
)
SELECT scenario, category, model, round(annual,2) AS annual_usd,
       dense_rank() OVER (PARTITION BY scenario ORDER BY round(annual,2)) AS cost_rank,
       round(annual-min(annual) OVER (PARTITION BY scenario),2) AS above_min_usd,
       round(crossover,4) AS ev_hybrid_break_even_usd_kwh
FROM totals;

-- 3. What annual growth did an investor actually compound?
-- Use complete, aligned years only. The year key is unique per ticker.
-- Compute the geometric mean in log space. First/last checks plus the row
-- count prevent a shorter history from appearing in a longer comparison.
CREATE VIEW investment_windows AS
WITH periods(n) AS (VALUES(1),(3),(5),(10),(15),(20),(25),(30),(40),(50),(60),(75),(100)),
stats AS (
    SELECT r.symbol,p.n, count(*) AS observed_years,
           100*(exp(avg(ln(1+r.pct/100.0)))-1) AS cagr,
           avg(r.pct) AS arithmetic_mean,
           min(r.pct) AS worst_year, sum(CASE WHEN pct<0 THEN 1 ELSE 0 END) AS down_years
    FROM annual_return r JOIN periods p ON r.yr BETWEEN 2026-p.n AND 2025
    GROUP BY r.symbol,p.n
    HAVING count(*)=p.n AND min(r.yr)=2026-p.n AND max(r.yr)=2025
)
SELECT s.symbol,s.n AS years,round(s.cagr,4) AS cagr_pct,
       round(s.arithmetic_mean,4) AS mean_pct, s.worst_year AS worst_pct,s.down_years,
       round(s.cagr-b.cagr,4) AS gap_to_sp500_pp
FROM stats s JOIN stats b ON b.n=s.n AND b.symbol='SP500';

SELECT * FROM housing_coverage ORDER BY metric,zip_count DESC;
SELECT * FROM area_benchmarks WHERE state='CA' AND prefix IN ('919','920','921');
SELECT * FROM commute_sensitivity ORDER BY scenario,cost_rank;
SELECT * FROM investment_windows WHERE symbol IN ('SP500','AAPL','KO','V')
ORDER BY years,symbol;
