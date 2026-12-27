-- An independent state income tax calculation using SQLite window functions.
-- Fixed annual pay for the example. Federal, payroll and city taxes stay outside
-- the comparison. The 50-state average excludes DC and includes no-wage-tax states.
CREATE TABLE tax_rules AS
SELECT rule.key AS st, json_extract(rule.value,'$.adjustment') AS deduction,
       json_extract(rule.value,'$.brackets') AS brackets
FROM raw_tax, json_each(doc,'$.states') rule;

CREATE VIEW state_bands AS
WITH floors AS (
  SELECT st, json_extract(b.value,'$[0]') AS floor_usd,
         json_extract(b.value,'$[1]') / 100.0 AS rate
  FROM tax_rules, json_each(brackets) b
)
SELECT *, LEAD(floor_usd,1,1e12) OVER (PARTITION BY st ORDER BY floor_usd) AS ceiling_usd
FROM floors;

CREATE VIEW relocation AS
WITH offer(gross) AS (VALUES(100000.0)),
tax_base AS (
  SELECT st,gross,max(0,gross-deduction *
    CASE WHEN st='SC' THEN min(1,max(0,(95000-gross)/55000.0)) ELSE 1 END
  ) AS taxable FROM tax_rules CROSS JOIN offer
), liability AS (
 SELECT a.st, gross, max(0,
   coalesce(sum(max(0,min(taxable,ceiling_usd)-floor_usd)*rate),0)
   + CASE WHEN a.st='OH' AND taxable>26050 THEN 332
          WHEN a.st='CA' THEN -158 ELSE 0 END
   ) AS annual_tax
 FROM tax_base a LEFT JOIN state_bands b USING(st)
 GROUP BY a.st, gross, taxable
)
SELECT *, avg(CASE WHEN st!='DC' THEN annual_tax END) OVER () AS state_average,
       100*annual_tax/gross AS effective_pct
FROM liability;
