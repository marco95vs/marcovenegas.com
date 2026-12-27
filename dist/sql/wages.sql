-- Annual pay in US dollars. BLS OEWS, May 2025, via O*NET Local Wages.
-- Run from the repository root with sqlite3 (JSON support required).
--   CREATE TEMP TABLE raw_wages(doc TEXT NOT NULL CHECK(json_valid(doc)));
--   INSERT INTO raw_wages SELECT CAST(readfile('dist/pay/wages.json') AS TEXT);
--   .read dist/sql/wages.sql
--   SELECT * FROM wage_coverage;
--   SELECT * FROM wage_exceptions;
-- analysis.py supplies the same input table from the public file.

PRAGMA foreign_keys = ON;

-- 1. Extract the official occupation codes and bilingual display labels.
CREATE TEMP TABLE occupation_json AS
SELECT job.key AS soc, job.value AS item, json_extract(doc, '$.source') AS template
FROM raw_wages, json_each(doc, '$.jobs') AS job;

CREATE TABLE occupation(
  soc TEXT PRIMARY KEY, name_en TEXT NOT NULL, name_es TEXT NOT NULL
);
INSERT INTO occupation
SELECT soc, json_extract(item, '$.names[0]'), json_extract(item, '$.names[1]')
FROM occupation_json;

-- 2. Flatten nested geographic records. Metro arrays also carry a name,
-- so remove that first element to line up all five percentiles.
-- The national figure appears on each state page. Cite CA for consistency.
CREATE TEMP TABLE staged_wage AS
WITH observations(soc, region, tier, state_code, amounts) AS (
  SELECT soc, 'US', 'US', 'CA', json_extract(item, '$.us')
  FROM occupation_json
  UNION ALL
  SELECT soc, st.key, 'state', st.key, st.value
  FROM occupation_json, json_each(item, '$.states') AS st
  UNION ALL
  SELECT soc, json_extract(m.value, '$[0]'), 'metro', st.key,
         json_remove(m.value, '$[0]')
  FROM occupation_json, json_each(item, '$.areas') AS st, json_each(st.value) AS m
)
SELECT soc, region, tier, state_code,
       json_extract(amounts, '$[0]') AS p10, json_extract(amounts, '$[1]') AS p25,
       json_extract(amounts, '$[2]') AS median, json_extract(amounts, '$[3]') AS p75,
       json_extract(amounts, '$[4]') AS p90
FROM observations;

-- 3. Cross-state metros can appear twice. Collapse equal values only.
-- Conflicting values fail the primary key instead of silently averaging.
CREATE TABLE wage(
  soc TEXT NOT NULL REFERENCES occupation, region TEXT NOT NULL,
  p10 INTEGER NOT NULL, p25 INTEGER NOT NULL, median INTEGER NOT NULL,
  p75 INTEGER NOT NULL, p90 INTEGER NOT NULL, PRIMARY KEY(soc,region),
  CHECK(p10>0 AND p10<=p25 AND p25<=median AND median<=p75 AND p75<=p90)
);
INSERT INTO wage
SELECT DISTINCT soc, region, p10, p25, median, p75, p90
FROM staged_wage;

-- 4. Trace every surviving row to one of the source pages that contains it.
CREATE TABLE wage_source(
  soc TEXT, region TEXT, tier TEXT CHECK(tier IN ('US','state','metro')),
  source_url TEXT NOT NULL, PRIMARY KEY(soc,region),
  FOREIGN KEY(soc,region) REFERENCES wage(soc,region)
);
INSERT INTO wage_source
SELECT s.soc, s.region, s.tier,
       replace(replace(o.template, '{soc}', s.soc), '{state}', min(s.state_code))
FROM staged_wage AS s JOIN occupation_json AS o USING (soc)
GROUP BY s.soc, s.region, s.tier, o.template;

-- 5. Compare equivalent occupations with a common national benchmark.
CREATE VIEW wage_benchmarks AS
SELECT w.soc, o.name_en, o.name_es, w.region, s.tier, s.source_url,
       w.p25, w.median, w.p75, us.median AS us_median,
       w.median - us.median AS gap_usd,
       ROUND(100.0 * (w.median - us.median) / NULLIF(us.median, 0), 1) AS gap_pct
FROM wage AS w
JOIN occupation AS o ON o.soc = w.soc
JOIN wage_source AS s ON s.soc = w.soc AND s.region = w.region
JOIN wage AS us ON us.soc = w.soc AND us.region = 'US';

-- Count occupations at each geographic level without treating missing data as zero pay.
CREATE VIEW wage_coverage AS
SELECT tier, COUNT(*) AS observations, COUNT(DISTINCT soc) AS occupations,
       COUNT(DISTINCT region) AS locations
FROM wage_benchmarks
GROUP BY tier;

-- Keep the audit independent of the inner joins above. A lost row is an error.
CREATE VIEW wage_exceptions AS
SELECT w.soc, w.region
FROM wage AS w
LEFT JOIN wage_benchmarks AS b ON b.soc=w.soc AND b.region=w.region
WHERE b.source_url IS NULL OR b.source_url NOT LIKE 'https://www.onetonline.org/link/localwages/%'
   OR w.p10 IS NULL OR w.p25 IS NULL OR w.median IS NULL OR w.p75 IS NULL OR w.p90 IS NULL
   OR w.p10 <= 0 OR w.p10 > w.p25 OR w.p25 > w.median OR w.median > w.p75
   OR w.p75 > w.p90 OR b.us_median <= 0;

-- Compare markets within each occupation. A tie shares a rank.
-- Ranks refer only to the metros in this extract, never all US cities.
CREATE VIEW metro_pay_rank AS
SELECT soc, name_en, region, median, gap_usd,
       DENSE_RANK() OVER (PARTITION BY soc ORDER BY median DESC) AS metro_rank
FROM wage_benchmarks
WHERE tier='metro';
