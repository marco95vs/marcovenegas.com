"""Check the published examples against the spreadsheet, SQL and website.

Run python3 verify.py from a checkout with Node.js installed.
Add --excel to extract the reviewed workbook without replacing a local copy.
"""
from base64 import b64decode
from io import BytesIO
from json import loads
from math import isclose
from pathlib import Path
from sqlite3 import connect
from subprocess import check_output
from sys import argv
from xml.etree.ElementTree import fromstring
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent
DATA = ROOT / 'dist' / 'research'
raw = loads((DATA / 'benchmarks.json').read_text(encoding='utf-8'))
encoded = (DATA / 'Loan_Analysis.xlsx.b64').read_bytes()
workbook = b64decode(b''.join(encoded.split()), validate=True)


def require(condition, label):
    if not condition:
        raise ValueError(label)


# Read cached results from the exact Excel file downloaded by the website.
sheets = {}
with ZipFile(BytesIO(workbook)) as book:
    require(book.testzip() is None, 'Damaged workbook archive')
    tabs = fromstring(book.read('xl/workbook.xml')).findall('.//{*}sheet')
    for i, tab in enumerate(tabs, 1):
        sheet = fromstring(book.read(f'xl/worksheets/sheet{i}.xml'))
        cells = sheet.findall('.//{*}c')
        require(all(c.get('t') != 'e' for c in cells), tab.get('name'))
        sheets[tab.get('name')] = {c.get('r'): c.findtext('{*}v') for c in cells}

require(list(sheets) == 'Summary Inputs Rates Cash Debt Scores Cards Audit'.split(),
        'Worksheet order or names changed')


def check(sheet, cell, expected, tol=0.000001):
    value = sheets[sheet][cell]
    ok = (value == expected if isinstance(expected, str)
          else isclose(float(value), expected, abs_tol=tol, rel_tol=0))
    require(ok, f'{sheet}!{cell} held {value} instead of {expected}')


for row in range(6, 15):
    check('Audit', 'C' + str(row), 0, 0.005)
    check('Audit', 'D' + str(row), 'OK')

# Independent SQL calculation discounts the payment stream one month at a time.
db = connect(':memory:')
offers = db.execute((ROOT / 'audit.sql').read_text(encoding='utf-8')).fetchall()
bank, examples = raw['bank'], raw['examples']
n, p = bank['months'], examples['principal']
for col, (description, rate, payment, interest, extra) in zip('CD', offers):
    check('Summary', col + '10', rate / 100)
    check('Summary', col + '11', payment, .005)
    check('Summary', col + '13', interest, .005)
    print(f'{description:14} {rate:5.2f}%   monthly ${payment:,.2f}   interest ${interest:,.2f}')
check('Summary', 'E13', offers[1][4], .005)

# Call the actual browser model, with no extra packages or network access.
js = """
const {payment,calc}=require('./dist/model.js');
const {examples:e,bank:b,auto}=require('./dist/research/benchmarks.json');
const {months:n,ratePct:r}=b, p=e.principal;
const {interest,secondInterest}=calc(0,p,n,r,e.comparisonPct);
const cash=calc(1,p,n,r,e.returnPct).schedule.at(-1);
const debt=calc(2,e.debt,e.debtMonths,e.debtRatePct,e.debtReturnPct).schedule.at(-1);
const tiers=auto.tiers.map(t=>[payment(p,n,t.newPct),payment(p,n,t.usedPct)]);
console.log(JSON.stringify({cash,debt,interest,secondInterest,tiers}));
"""
model = loads(check_output(['node', '-e', js], cwd=ROOT))
check('Summary', 'C13', model['interest'])
check('Summary', 'D13', model['secondInterest'])
for row, case in [('18', 'cash'), ('19', 'debt')]:
    _, upfront, invested = model[case]
    for col, value in zip('CDE', [upfront, invested, upfront - invested]):
        check('Summary', col + row, value)

tiers = raw['auto']['tiers']
require(len(tiers) == 5 and tiers[-1]['max'] == 850, 'Unexpected credit coverage')
first = 300
for i, tier in enumerate(tiers):
    row = str(i + 12)
    require(tier['min'] == first <= tier['max'], 'Gap or overlap in score bands')
    first = tier['max'] + 1
    new, used = model['tiers'][i]
    check('Scores', 'B' + row, f"{tier['min']}–{tier['max']}")
    for col, value in zip('CDEFG', [tier['newPct']/100, tier['usedPct']/100,
                                   new, used, (used-new)*n]):
        check('Scores', col + row, value)
check('Scores', 'C20', n*(model['tiers'][2][0]-model['tiers'][3][0]))

# Each group is a separate published survey estimate. Never average the rows
# to infer a national rate or join the survey to individual credit scores.
cards = raw['cards']
for start, rows in [(9, [cards['overall']]), (14, cards['age']), (22, cards['income'])]:
    for i, (group, owns, holders, adults) in enumerate(rows, start):
        require(0 <= adults <= min(owns, holders) <= max(owns, holders) <= 100, group)
        require(abs(owns*holders/100-adults) <= 1.5, 'Review rounding for '+group)
        values = [group, owns/100, holders/100, adults/100, holders-adults]
        for col, value in zip('BCDEF', values):
            check('Cards', col + str(i), value)

print('Passed 8 sheets, 9 residuals, 3 decisions, 5 score bands and 9 survey rows.')
if '--excel' in argv:
    with open('Loan_Analysis.xlsx', 'xb') as output:
        output.write(workbook)
    print('Saved Loan_Analysis.xlsx')
