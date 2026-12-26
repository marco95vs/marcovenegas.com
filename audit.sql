-- Independent check of the dashboard example in SQLite 3.
-- Run with sqlite3 :memory: < audit.sql or paste into a SQLite editor.
-- Reference: Federal Reserve G.19, series RIFLPBCIANM60NM, August 2026.
-- The 11% comparison is hypothetical. Both loans assume zero fees.
-- Instead of a closed-form payment, discount each monthly $1 cash flow.
WITH RECURSIVE
offers(scenario, principal, months, annual_percent) AS (
    VALUES ('Benchmark', 30000.0, 60, 7.54),
           ('Illustration', 30000.0, 60, 11.00)
),
discounts(scenario, month, present_value) AS (
    SELECT scenario, 0, 1.0 FROM offers
    UNION ALL
    SELECT d.scenario, d.month + 1, d.present_value / (1 + o.annual_percent / 1200.0)
    FROM discounts AS d JOIN offers AS o USING (scenario)
    WHERE d.month < o.months
),
payments AS (
    SELECT o.scenario, o.principal, o.months, o.annual_percent,
           o.principal / SUM(d.present_value) AS payment
    FROM offers AS o JOIN discounts AS d USING (scenario)
    WHERE d.month > 0
    GROUP BY o.scenario, o.principal, o.months, o.annual_percent
),
costs AS (
    SELECT *, months * payment - principal AS interest FROM payments
)
SELECT scenario, annual_percent, ROUND(payment, 2) AS monthly_usd,
       ROUND(interest, 2) AS interest_usd,
       ROUND(interest - MIN(interest) OVER (), 2) AS additional_cost_usd
FROM costs
ORDER BY interest;
