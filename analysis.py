"""Load public website data into an in-memory SQLite database and run portfolio.sql."""
import json
import math
from pathlib import Path
import sqlite3
import subprocess

DIST = Path(__file__).resolve().parent / "dist"


def read(name):
    return json.loads((DIST / name).read_text(encoding="utf-8"))


def build():
    db = sqlite3.connect(":memory:")
    db.create_function("ln", 1, math.log)
    db.create_function("exp", 1, math.exp)
    db.executescript("""
        PRAGMA foreign_keys=ON;
        CREATE TABLE geography(zip TEXT PRIMARY KEY CHECK(length(zip)=5), state TEXT NOT NULL);
        CREATE TABLE housing_observation(
          zip TEXT REFERENCES geography, metric TEXT, usd REAL NOT NULL CHECK(usd>0),
          PRIMARY KEY(zip, metric));
        CREATE TABLE vehicle(category TEXT, model TEXT, city REAL CHECK(city>0),
          highway REAL CHECK(highway>0), is_default INTEGER, PRIMARY KEY(category,model));
        CREATE TABLE energy(scenario TEXT PRIMARY KEY, gallon REAL, kwh REAL);
        CREATE TABLE annual_return(symbol TEXT, yr INTEGER, pct REAL NOT NULL CHECK(pct>-100),
          PRIMARY KEY(symbol,yr));
    """)
    # Decode the same lossless crosswalk used by the two calculators.
    codes = json.loads(subprocess.check_output(["node", "-e", """
      const d=require('./commute/model.js');
      const rows=d.unpack(require('./commute/zips.json').ranges);
      console.log(JSON.stringify([...rows].map(([zip,key])=>[zip,key.slice(0,2)])));
    """], cwd=DIST))
    db.executemany("INSERT INTO geography VALUES (?,?)", codes)
    h = read("housing/data.json")
    db.executescript("""
        CREATE TABLE unit_rent(
          zip TEXT REFERENCES geography, bedrooms INTEGER CHECK(bedrooms BETWEEN 0 AND 4),
          rent INTEGER NOT NULL CHECK(rent>0), source TEXT NOT NULL,
          PRIMARY KEY(zip,bedrooms));
        CREATE TABLE fleet(yr INTEGER,category TEXT,model TEXT,city REAL NOT NULL,
          highway REAL NOT NULL,combined REAL NOT NULL,
          PRIMARY KEY(yr,category,model));
    """)
    for part in ("rents0", "rents1"):
        for source, rows in read("housing/" + part + ".json").items():
            for amounts, zips in rows:
                for z in zips.split():
                    h["rentFY2027"].setdefault(z, amounts[2])
                    db.executemany("INSERT INTO unit_rent VALUES(?,?,?,?)",
                                   [(z, i, amount, source) for i, amount in enumerate(amounts)])
    for metric, values in (("rent", h["rentFY2027"]), ("sale", h["sale"]["prices"])):
        db.executemany("INSERT INTO housing_observation VALUES (?,?,?)",
                       ((z, metric, value) for z, value in values.items()))
    fleet = read("commute/data.json")
    for category in ("gas", "hybrid", "ev"):
        db.executemany("INSERT INTO vehicle VALUES (?,?,?,?,?)",
            ((category, car[0], car[1], car[2], int(i == 0))
             for i, car in enumerate(fleet[category])))
    for year, catalog in {"2025": fleet, **read("commute/years.json")}.items():
        for category in ("gas", "hybrid", "ev"):
            db.executemany("INSERT INTO fleet VALUES(?,?,?,?,?,?)",
                           [(int(year), category, *row[:4]) for row in catalog[category]])
    gas = next(price for region, price in fleet["metros"] if region == "San Diego, CA")
    db.executemany("INSERT INTO energy VALUES (?,?,?)", [
        ("SD utility average", gas, fleet["utility"]["SDG&E"]),
        ("SD EV summer super-off-peak", gas, fleet["sdge"]["superSummer"]),
        ("Illustrative public charging", gas, 0.60)])
    for ticker, _, start, series, _ in read("stocks/returns.json")["rows"]:
        if start + len(series) != 2026:
            raise ValueError(ticker)
        db.executemany("INSERT INTO annual_return VALUES (?,?,?)",
                       ((ticker, start+i, v) for i, v in enumerate(series)))
    db.executescript((DIST / "sql/portfolio.sql").read_text(encoding="utf-8"))
    db.executescript((DIST / "sql/decision_cases.sql").read_text(encoding="utf-8"))
    return db


if __name__ == "__main__":
    con = build()
    assert con.execute("SELECT sum(zip_count) FROM housing_coverage").fetchone()[0] == 2*41689
    assert con.execute("SELECT count(*) FROM investment_windows WHERE symbol='V'").fetchone()[0] == 5
    assert con.execute("SELECT count(*) FROM quality_exceptions").fetchone()[0] == 0
    assert con.execute("SELECT count(*) FROM fleet").fetchone()[0] == 604
    assert con.execute("SELECT count(*) FROM investment_windows").fetchone()[0] == 668
    assert con.execute("SELECT count(*) FROM rolling_decade WHERE symbol='SP500'").fetchone()[0] == 91
    assert con.execute("SELECT count(*) FROM commute_sensitivity").fetchone()[0] == 9
    for query in ("housing_coverage ORDER BY metric,zip_count DESC",
                  "area_benchmarks WHERE prefix IN ('919','920','921') ORDER BY prefix,metric",
                  "commute_sensitivity ORDER BY scenario,cost_rank",
                  "investment_windows WHERE symbol IN ('SP500','AAPL','KO','V') AND years IN (10,30,50,100) ORDER BY years,symbol",
                  "bedroom_upgrade WHERE prefix IN ('921','770','606') ORDER BY prefix",
                  "route_shortlist WHERE yr=2026 AND cost_rank=1 ORDER BY route,category",
                  "rolling_decade WHERE symbol='AAPL' ORDER BY last_yr DESC LIMIT 5",
                  "year_end_drawdown WHERE symbol='SP500' ORDER BY drawdown_pct LIMIT 3",
                  "raise_affordability WHERE state IN ('CA','TX','IL') ORDER BY state",
                  "quality_exceptions"):
        result = con.execute("SELECT * FROM " + query)
        print("\n" + " | ".join(c[0] for c in result.description))
        for row in result:
            print(" | ".join(map(str, row)))
    con.close()
