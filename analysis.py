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
        CREATE TEMP TABLE raw_wages(doc TEXT NOT NULL CHECK(json_valid(doc)));
        CREATE TABLE credit_band(floor_score INTEGER PRIMARY KEY, new_apr REAL, used_apr REAL);
    """)
    db.execute("INSERT INTO raw_wages VALUES (?)", ((DIST/"pay/wages.json").read_text(encoding="utf-8"),))
    db.executescript((DIST / "sql/wages.sql").read_text(encoding="utf-8"))
    db.executemany("INSERT INTO credit_band VALUES (?,?,?)",
                   [(r["min"],r["newPct"],r["usedPct"]) for r in read("research/benchmarks.json")["auto"]["tiers"]])
    for table, source, query in (("raw_catalog","pay/catalog.json","specialties"),
                                 ("raw_tax","pay/tax.json","relocation")):
        db.execute(f"CREATE TEMP TABLE {table}(doc TEXT NOT NULL CHECK(json_valid(doc)))")
        db.execute(f"INSERT INTO {table} VALUES (?)", ((DIST/source).read_text(encoding="utf-8"),))
        db.executescript((DIST/f"sql/{query}.sql").read_text(encoding="utf-8"))
    db.execute("CREATE TABLE card_survey(population TEXT PRIMARY KEY,card_owners INT,among_owners INT,among_adults INT)")
    db.execute("INSERT INTO card_survey VALUES(?,?,?,?)",read("research/benchmarks.json")["cards"]["overall"])
    return db

def examples(con):
    # Keep the query and the numbers shown beside it reproducible as one unit.
    labels={
        "icu":["Specialties / wage groups / annual median","Especialidades / grupos salariales / mediana anual","{} / {} / ${:,.0f}"],
        "analysts":["Analyst menu options / unique BLS categories","Opciones de analista / categorías únicas del BLS","{} / {}"],
        "state":["CA income tax / 50-state average","Impuesto de California / promedio de 50 estados","${:,.2f} / ${:,.2f}"],
        "move":["Annual / monthly state income tax difference","Diferencia estatal anual / mensual","${:,.2f} / ${:,.2f}"],
        "indexrate":["Annualized S&P 500 return · 1996–2025","Rendimiento anualizado del S&P 500 · 1996–2025","{:.2f}%"],
        "cards":["Own a card / roll over among owners / estimated and reported shares of all adults","Con tarjeta / con saldo entre titulares / proporciones estimada y publicada de todos los adultos","{}% / {}% / {:.0f}% / {}%"],
        "nursing":["Registered nurses · San Diego, US and difference","Enfermería registrada · San Diego, EE. UU. y diferencia","${:,.0f} / ${:,.0f} / ${:,.0f}"],
        "coverage":["Occupations and wage records","Ocupaciones y registros salariales","{:,.0f} / {:,.0f}"],
        "trace":["Software developers · California source","Desarrollo de software · Fuente de California","{}"],
        "range":["Truck drivers in San Diego · 25th, 50th and 75th percentiles","Camioneros en San Diego · Percentiles 25, 50 y 75","${:,.0f} / ${:,.0f} / ${:,.0f}"],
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
    assert con.execute("SELECT COUNT(*) FROM staged_wage").fetchone() == (5135,)
    assert con.execute("SELECT COUNT(*) FROM wage_exceptions").fetchone() == (0,)
    assert con.execute("SELECT COUNT(*) FROM wage_benchmarks").fetchone() == (5123,)
    assert con.execute("SELECT COUNT(*) FROM occupation").fetchone() == (132,)
    assert results["nursing"]["output"] == "$139,520 / $97,550 / $41,970"
    assert results["trace"]["output"] == "https://www.onetonline.org/link/localwages/15-1252.00?st=CA"
    assert con.execute("SELECT count(*), count(distinct soc) FROM san_diego_jobs").fetchone()==(228,132)
    assert con.execute("SELECT count(*) FROM relocation").fetchone()==(51,)
    assert results["indexrate"]["output"]=="10.35%"
    assert results["icu"]["output"]=="2 / 1 / $139,520"
    state_js = json.loads(subprocess.check_output(["node","-e","""
      const T=require('./pay/taxes.js'), d=require('./pay/tax.json');
      console.log(JSON.stringify(Object.fromEntries(Object.keys(d.states).map(k=>[k,T.calculate(d,k,1e5)]))));
    """],cwd=DIST))
    for state, amount, mean in con.execute("SELECT st, annual_tax, state_average FROM relocation"):
        assert abs(state_js[state]["income"]-amount)<1e-6, state
        assert abs(state_js[state]["average"]-mean)<1e-6, state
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
