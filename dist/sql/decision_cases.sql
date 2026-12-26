-- Marco Venegas | Reproducible analyst case studies | SQLite
-- Run python3 analysis.py. All dollar amounts are nominal USD.
-- Each view states its grain so a dashboard can join it without inflating totals.

-- 4. How much more does a second bedroom cost in each postal area?
-- Grain: state + 3-digit prefix. Only use ZIPs with BOTH bedroom counts.
-- The paired difference controls for geography. Do not subtract two
-- independent regional medians. Each ZIP has equal weight.
CREATE VIEW bedroom_upgrade AS
WITH paired AS (
  SELECT g.state, substr(a.zip,1,3) AS prefix, a.zip,
         b.rent-a.rent AS monthly_increment
  FROM unit_rent a
  JOIN unit_rent b ON b.zip=a.zip AND b.bedrooms=2
  JOIN geography g ON g.zip=a.zip
  WHERE a.bedrooms=1
), ranked AS (
  SELECT *, row_number() OVER w AS position,
         count(*) OVER (PARTITION BY state,prefix) AS zip_count
  FROM paired
  WINDOW w AS (PARTITION BY state,prefix ORDER BY monthly_increment,zip)
)
SELECT state,prefix,zip_count,
       avg(monthly_increment) FILTER (WHERE position IN ((zip_count+1)/2,(zip_count+2)/2))
          AS median_extra_monthly_usd,
       12*max(monthly_increment) AS max_extra_annual_usd
FROM ranked GROUP BY state,prefix,zip_count HAVING zip_count>=3;

-- 5. How much does driving mix change the top three vehicles?
-- Grain: vehicle x route at one utility benchmark. Reuse city/highway
-- consumption rather than averaging MPG. Dense ranks retain tied trims.
CREATE VIEW route_shortlist AS
WITH routes(route,city,highway) AS
 (VALUES ('City',40.0,0.0),('Mixed',15.0,25.0),('Highway',0.0,40.0)),
costed AS (
 SELECT r.route,f.yr,f.category,f.model,
        round(250*(city_miles/f.city+highway_miles/f.highway)*
            CASE WHEN f.category='ev' THEN 33.7*p.kwh ELSE p.gallon END,2) AS cost
 FROM fleet f
 CROSS JOIN (SELECT route,city AS city_miles,highway AS highway_miles FROM routes) r
 CROSS JOIN energy p WHERE p.scenario='SD utility average'
), ranked AS (
 SELECT *,dense_rank() OVER (PARTITION BY route,yr,category ORDER BY cost) AS cost_rank,
        max(cost) OVER (PARTITION BY yr,category,model)
       -min(cost) OVER (PARTITION BY yr,category,model) AS spread
 FROM costed
)
SELECT route,yr,category,model,cost AS annual_usd,cost_rank,
       round(spread,2) AS route_sensitivity_usd
FROM ranked WHERE cost_rank<=3;

-- 6. Did the investment beat the index consistently, or only at one endpoint?
-- Grain: symbol x ending year, rolling ten full calendar years. Partition
-- before joining to avoid contaminating one ticker with another's history.
CREATE VIEW rolling_decade AS
WITH windows AS (
 SELECT symbol,yr, min(yr) OVER w AS first_yr,count(*) OVER w AS observed,
        100*(exp(avg(ln(1+pct/100.0)) OVER w)-1) AS cagr,
        sum(CASE WHEN pct<0 THEN 1 ELSE 0 END) OVER w AS loss_years
 FROM annual_return
 WINDOW w AS (PARTITION BY symbol ORDER BY yr ROWS BETWEEN 9 PRECEDING AND CURRENT ROW)
), complete AS (
 SELECT * FROM windows WHERE observed=10 AND yr-first_yr=9
)
SELECT s.symbol,s.first_yr,s.yr AS last_yr,round(s.cagr,4) AS cagr_pct,
       s.loss_years,round(s.cagr-b.cagr,4) AS excess_pp
FROM complete s JOIN complete b ON s.yr=b.yr AND b.symbol='SP500';

-- 7. How far below a prior year-end high did an investment fall?
-- Grain: symbol x year. Seed a 1.0 starting value to catch a negative first
-- year. These annual observations cannot measure an intrayear trough.
CREATE VIEW year_end_drawdown AS
WITH series AS (
 SELECT symbol,yr,exp(sum(ln(1+pct/100.0)) OVER (
 PARTITION BY symbol ORDER BY yr ROWS UNBOUNDED PRECEDING)) AS wealth
 FROM annual_return
), peaks AS (
 SELECT *, max(1.0,max(wealth) OVER
   (PARTITION BY symbol ORDER BY yr ROWS UNBOUNDED PRECEDING)) AS high
 FROM series
)
SELECT symbol,yr,round(100*(wealth/high-1),3) AS drawdown_pct
FROM peaks;

-- 8. Will a raise cover going from one bedroom to two?
-- Match an illustrative $5,000 raise with a 30% combined marginal rate
-- and $50/month of new travel. Apply the change within each ZIP.
CREATE VIEW raise_affordability AS
WITH scenario(gross,tax,extra_travel) AS (VALUES (5000.0,0.30,50.0)),
remaining AS (
 SELECT r.zip,g.state, (gross*(1-tax)/12-extra_travel)-(b.rent-r.rent) AS net
 FROM unit_rent r JOIN unit_rent b ON b.zip=r.zip AND b.bedrooms=2
 JOIN geography g ON g.zip=r.zip CROSS JOIN scenario
 WHERE r.bedrooms=1
)
SELECT state,count(*) AS paired_zips,sum(net>=0) AS covered_zips,
       round(100.0*sum(net>=0)/count(*),1) AS share_covered_pct,
       round(avg(net),2) AS avg_left_monthly_usd
FROM remaining GROUP BY state;

-- 9. Audit the units and joins before reporting results. Expect zero rows.
CREATE VIEW quality_exceptions AS
 SELECT 'unexpected bedroom coverage' AS issue,zip AS item
 FROM unit_rent GROUP BY zip HAVING count(*)<>5
 UNION ALL SELECT '2BR mismatch',u.zip
 FROM unit_rent u LEFT JOIN housing_observation h ON u.zip=h.zip AND h.metric='rent'
 WHERE u.bedrooms=2 AND (h.usd IS NULL OR h.usd<>u.rent)
 UNION ALL SELECT 'gap in history',symbol
 FROM annual_return GROUP BY symbol HAVING count(*)<>max(yr)-min(yr)+1
 UNION ALL SELECT 'invalid efficiency',model FROM fleet
 WHERE min(city,highway,combined)<=0 OR combined<min(city,highway)-1
       OR combined>max(city,highway)+1;
