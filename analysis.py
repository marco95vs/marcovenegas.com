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
    db.executescript("""
        CREATE TABLE wage(soc TEXT, region TEXT, p10 INTEGER, p25 INTEGER, median INTEGER,
          p75 INTEGER, p90 INTEGER, PRIMARY KEY(soc,region),
          CHECK(p10<=p25 AND p25<=median AND median<=p75 AND p75<=p90));
        CREATE TABLE credit_band(floor_score INTEGER PRIMARY KEY, new_apr REAL, used_apr REAL);
    """)
    for soc, item in read("pay/wages.json")["jobs"].items():
        regions = {"US":item["us"], **item["states"]}
        for areas in item["areas"].values():
            for region,*v in areas:
                if regions.setdefault(region,v) != v:
                    raise ValueError((soc,region))
        db.executemany("INSERT INTO wage VALUES(?,?,?,?,?,?,?)",
                       [(soc,region,*v) for region,v in regions.items()])
    db.executemany("INSERT INTO credit_band VALUES (?,?,?)",
                   [(r["min"],r["newPct"],r["usedPct"]) for r in read("research/benchmarks.json")["auto"]["tiers"]])
    return db

def examples(con):
    # Keep the query and the numbers shown beside it reproducible as one unit.
    labels={
        "home":["Sale ZIPs with two-bedroom schedules","ZIP de venta con tablas de dos recámaras","{:,.0f}"],
        "pay":["San Diego analyst median and gap vs US","Mediana de analistas en San Diego y diferencia nacional","${:,.0f} / ${:,.0f}"],
        "housing":["92101 · Home at 3% and down payment at 4% after 30 years","92101 · Casa al 3% y enganche al 4% a 30 años","${:,.0f} / ${:,.0f}"],
        "commute":["2025 RAV4 hybrid savings over 10,000 miles","Ahorro del RAV4 híbrido 2025 en 10,000 millas","${:,.2f}"],
        "loans":["Months and interest at $700 per month","Meses e interés con pagos de $700","{:.0f} / ${:,.2f}"],
        "research":["New auto interest spread across score bands","Diferencia de intereses por puntaje, auto nuevo","${:,.2f}"],
        "stocks":["S&P 500 worst year-end drop, 1926–2025","Peor caída al cierre del S&P 500, 1926–2025","{:.2f}%"],
        "lab":["Monthly gain after a move","Ganancia mensual después de la mudanza","${:,.2f}"]
    }
    out={}
    for part in (DIST/"sql/examples.sql").read_text().split("-- @")[1:]:
        key,sql=part.strip().split("\n",1)
        row,=con.execute(sql).fetchall()
        en,es,fmt=labels[key]
        out[key]=dict(query=sql,title=[en,es],output=fmt.format(*row).replace("$-","−$"))
    assert set(out)==set(labels)
    return out



if __name__ == "__main__":
    con = build()
    results = examples(con)
    assert results == read("sql/examples.json")
    print("Verified",len(results),"SQL results and",con.execute("SELECT count(*) FROM wage").fetchone()[0],"wage rows")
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
