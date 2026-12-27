"""Build the matched ZIP extract and a reproducible source download.

Only the public files listed below may enter the archive. Run from any path.
"""
import csv
import json
from pathlib import Path
from subprocess import check_output
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
DATA = DIST / "housing"
FILES = """previews.py dist/map.json dist/home.js dist/lab/index.html dist/lab/model.js
dist/resume/index.html dist/commute/years.json dist/housing/rents0.json dist/housing/rents1.json
dist/sql/decision_cases.sql dist/sql/examples.sql dist/sql/examples.json
dist/metrics.js dist/insights.css dist/insights.js dist/details.js
dist/housing/case.js dist/housing/history.js dist/stocks/cpi.js
dist/pay/index.html dist/pay/wages.json dist/pay/app.js dist/pay/search.js dist/pay/catalog.json dist/pay/tax.json dist/pay/taxes.js dist/pay/takehome.js
dist/sql/specialties.sql dist/sql/relocation.sql dist/sql/index.html dist/sql/wages.sql
README.md audit.sql test.js verify.py release.py analysis.py
dist/sql/portfolio.sql dist/stocks/index.html dist/stocks/returns.json dist/stocks/model.js dist/stocks/app.js
dist/index.html dist/model.js dist/nav.js
dist/commute/index.html dist/commute/app.js dist/commute/model.js
dist/commute/data.json dist/commute/zips.json
dist/housing/index.html dist/housing/model.js dist/housing/data.json dist/housing/paired.csv
dist/loans/index.html dist/loans/app.js dist/loans/style.css
dist/research/index.html dist/research/benchmarks.json dist/research/Loan_Analysis.xlsx.b64
dist/profile/index.html""".split()


def paired():
    home = json.loads((DATA / "data.json").read_text(encoding="utf-8"))
    refs = home["sources"]
    sale = home["sale"]
    for part in ("rents0.json", "rents1.json"):
        for url, rows in json.loads((DATA / part).read_text()).items():
            for sizes, zips in rows:
                for z in zips.split():
                    if z not in home["rentFY2027"]:
                        home["rentFY2027"][z] = sizes[2]
                        refs["rentByZip"][z] = url
    # Use the same lossless ZIP decoder as the site. Avoid duplicating geo logic.
    states = json.loads(check_output(["node", "-e", """
        const index = require('./dist/commute/model.js').unpack(
          require('./dist/commute/zips.json').ranges);
        const zips = Object.keys(require('./dist/housing/data.json').sale.prices);
        console.log(JSON.stringify(Object.fromEntries(
          zips.map(z => [z, index.get(z).slice(0,2)]))));
    """], cwd=ROOT))
    with (DATA / "paired.csv").open("w", encoding="utf-8", newline="") as dest:
        out = csv.writer(dest, lineterminator="\n")
        out.writerow(["zip", "state", "checked", "monthly_2br_gross_rent_usd_fy2027",
                      "median_sale_usd_3mo_to_2026_11", "median_monthly_hoa_usd",
                      "reporting_homes", "tax_pct", "tax_basis", "rent_source",
                      "price_source", "hoa_source", "tax_source"])
        for z, state in sorted(states.items()):
            fee, count = home["hoaDuesAndCount"].get(z, ("", ""))
            ca = state == "CA"
            out.writerow([z, state, home["checked"], home["rentFY2027"][z],
                          sale["prices"][z], fee, count,
                          1 if ca else home["taxRates2024"][state],
                          "CA base excluding assessments" if ca else "2024 state effective",
                          refs["rentByZip"].get(z, refs["rent"].format(zip=z)),
                          sale["url"].format(zip=z), refs["hoa"] if count else "",
                          refs["ca" if ca else "tax"]])
    print(f"Paired {len(states)} ZIP benchmarks")


def archive():
    cards = ["home","commute","housing","stocks","loans","research","lab","profile","resume","pay","sql"]
    images = ["dist/previews/" + name + ".png" for name in cards]
    if not all((ROOT / image).is_file() for image in images):
        from previews import render
        render()
    public_files = FILES + images
    path = DIST / "portfolio-source.zip"
    with ZipFile(path, "w") as bundle:
        for rel in sorted(public_files):
            f = ROOT / rel
            if f.resolve() != f or not f.is_file():
                raise ValueError(f"Missing or linked file: {rel}")
            info = ZipInfo(rel)
            info.external_attr = 0o100644 << 16
            bundle.writestr(info, f.read_bytes(), compress_type=ZIP_DEFLATED)
    with ZipFile(path) as check:
        if check.testzip() or set(check.namelist()) != set(public_files):
            raise ValueError("Source archive failed verification")
    print(f"Verified {len(public_files)} public files in {path.name}")


if __name__ == "__main__":
    from analysis import build, examples
    (DIST/"sql/examples.json").write_text(json.dumps(examples(build()),ensure_ascii=False,indent=2)+"\n")
    paired()
    archive()
