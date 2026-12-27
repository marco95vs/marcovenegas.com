-- Input: one JSON document in raw_catalog, the same dropdowns used by visitors.
-- An option is a path through two menus. It does not create a wage observation.
CREATE TABLE specialty (
  profession TEXT NOT NULL, option_number INTEGER NOT NULL,
  title_en TEXT NOT NULL, title_es TEXT NOT NULL,
  specialty_en TEXT NOT NULL, specialty_es TEXT NOT NULL,
  soc TEXT NOT NULL REFERENCES occupation,
  PRIMARY KEY(profession, option_number)
);
INSERT INTO specialty
SELECT f.key, o.key, json_extract(f.value,'$.names[0]'),
       json_extract(f.value,'$.names[1]'), json_extract(o.value,'$[1]'),
       json_extract(o.value,'$[2]'), json_extract(o.value,'$[0]')
FROM raw_catalog, json_each(doc) f, json_each(f.value, '$.options') o;

-- The named occupation next to a specialty makes proxy matches visible.
-- Use DISTINCT soc before aggregating wages to avoid double-counting nurses.
CREATE VIEW specialty_pay AS
SELECT s.*, b.name_en AS benchmark, b.region, b.median, b.source_url,
       CASE WHEN s.specialty_en = b.name_en THEN 'direct' ELSE 'broader' END AS match_type
FROM specialty s JOIN wage_benchmarks b USING(soc);

-- Simulate a ZIP-matched metro, state, US fallback. Returns one row per option.
-- To test another location, replace the two values in requested.
CREATE VIEW san_diego_jobs AS
WITH requested(metro, st) AS (VALUES ('San Diego-Chula Vista-Carlsbad, CA','CA')),
ranked AS (
  SELECT p.*, ROW_NUMBER() OVER (
    PARTITION BY profession, option_number
    ORDER BY CASE region WHEN metro THEN 1 WHEN st THEN 2 ELSE 3 END
  ) AS preference
  FROM specialty_pay p CROSS JOIN requested
  WHERE region IN (metro,st,'US')
)
SELECT * FROM ranked WHERE preference=1;
