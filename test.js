const assert = require('node:assert/strict');
const {payment,calc} = require('./dist/model.js');
function check(actual, expected, tolerance=0.005) {
  assert.ok(Math.abs(actual-expected)<tolerance, actual+' differs from '+expected);
}

// Regression examples reconcile the displayed results with the rate study.
check(payment(30000,60,6),579.98);
check(payment(12000,12,0),1000);
const benchmark = calc(0,30000,60,7.54,11);
check(benchmark.interest,6102.53);
check(benchmark.secondInterest,9136.36);
check(benchmark.secondInterest-benchmark.interest,3033.83);
const [,cash,financed] = calc(1,30000,60,7.54,5).schedule.at(-1);
check(cash,40919.86);
check(financed,38500.76);
check(cash-financed,2419.10);
check(calc(2,10000,36,18,6).schedule.at(-1)[1]-calc(2,10000,36,18,6).schedule.at(-1)[2],2254.14);

for (const months of [1,12,36,60,84,120,360]) {
  for (const rate of [0,0.01,4.5,7.54,25]) {
    const result = calc(0,30000,months,rate,0);
    check(result.installment*months,30000+result.interest,1e-6);
    check(result.secondInterest,0);
    assert.equal(result.schedule.length,months+1);
    // At equal borrowing and investment rates, the two net paths coincide.
    for (const [,a,b] of calc(1,30000,months,rate,rate).schedule) check(a,b,1e-5);
    // Independent future value calculation, including a negative return.
    for (const percent of [-5,0,8]) {
      const r=percent/1200;
      const factor=r===0?months:((1+r)**months-1)/r;
      const [,saved,lump] = calc(2,30000,months,rate,percent).schedule.at(-1);
      check(lump,30000*(1+r)**months,1e-5);
      check(saved,result.installment*factor,1e-5);
    }
  }
}
console.log('Passed payment, interest, balance and investment comparisons.');

// Commute estimates use the same local data and pure functions as the page.
const driving = require('./dist/commute/model.js');
const d = require('./dist/commute/data.json');
const index = driving.unpack(require('./dist/commute/zips.json').ranges);
const lookup = zip => driving.prices(zip,index,d);
assert.equal(index.size,41689);
const states=new Set(),areas=new Set();
for(const zip of index.keys()){
 const zone=lookup(zip);
 assert.ok(zone.gas>0&&zone.power>0&&d.sources[zone.gasSource]&&d.sources[zone.powerSource],zip);
 states.add(zone.state);
 if(zone.gasSource!=='gas')areas.add(zone.region);
}
assert.equal(states.size,51);
assert.equal(areas.size,d.metros.length);
assert.equal(lookup('00000'),null);
assert.equal(lookup('123').state,'NY');
assert.equal(lookup('1234'),null);
assert.equal(lookup('92101').utility,'SDG&E');
assert.equal(lookup('02108').state,'MA');
assert.equal(lookup('10001').state,'NY');
assert.equal(lookup('90210').region,'Los Angeles-Long Beach, CA');
const cars=[d.gas[0],d.hybrid[0],d.ev[0]];
const trip={miles:40,city:15,highway:25,split:false,days:5,weeks:50,gas:5.3056,power:.456,cars};
const estimate=changes=>driving.estimate({...trip,...changes});
const base=estimate({});
check(base.rows[0].costs[0],40/30*5.3056);
check(base.rows[1].costs[1],200/39*5.3056);
check(base.rows[2].costs[2],10000/117*33.7*.456/12);
check(base.rows[2].costs[3],10000/117*33.7*.456);
check(estimate({power:base.breakEven}).rows[2].costs[3],base.rows[1].costs[3],.000001);
const splitTrip=estimate({split:true});
check(splitTrip.rows[0].quantity,15/27+25/34);
check(splitTrip.rows[1].quantity,15/41+25/38);
check(splitTrip.rows[2].quantity,(15/123+25/111)*33.7);
check(estimate({split:true,city:0,highway:100}).rows[2].quantity,100/111*33.7);
check(estimate({split:true,city:100,highway:0}).rows[1].quantity,100/41);
check(estimate({power:0}).rows[2].costs[3],0);
assert.equal(estimate({miles:0}).breakEven,null);
for(const changes of [{weeks:53},{days:0},{days:1.5},{miles:NaN},{gas:-1},{power:Infinity},{split:true,city:-1}])assert.throws(()=>estimate(changes));
for(const [i,key] of ['gas','hybrid','ev'].entries()){
 for(const vehicle of d[key]){
  const all=cars.slice();all[i]=vehicle;
  const r=estimate({cars:all}).rows[i];
  check(r.annualUnits,10000*(i===2?33.7:1)/vehicle[3]);
 }
}
console.log('Verified',index.size,'ZIP mappings,',areas.size,'metro benchmarks, route splits, rates and annualization.');
console.table(base.rows.map(row=>[row.model,...row.costs.map(amount=>amount.toFixed(2))]));

// Housing. Synthetic checks isolate each cash flow from the market snapshot.
const housing = require('./dist/housing/model.js');
const housingData = housing.extend(require('./dist/housing/data.json'),[require('./dist/housing/rents0.json'),require('./dist/housing/rents1.json')]);
const neutral = {
  price:120000, term:10, down:0, rate:0, closing:0, tax:0,  pmi:0,
  roi:0, years:10, inflation:0, hoa:0, insurance:0, extra:0, utility:0,
  rent:1000, renter:0, rentGrowth:0, gain:0, sale:0
};
const scenario = changes => housing({...neutral,...changes});
const zeroLoan = scenario({});
check(zeroLoan.first.own,1000);
check(zeroLoan.first.rent,1000);
check(zeroLoan.years[0].balance,108000);
check(zeroLoan.end.balance,0);
check(zeroLoan.end.owner,120000);
check(zeroLoan.end.rentFund,0);
check(scenario({years:11}).end.buyFund,12000);
check(scenario({down:100,rent:0}).end.difference,0);
check(scenario({down:100,rate:7,rent:0,roi:4}).end.rentFund,120000*1.04**10);
check(scenario({down:100,closing:2,sale:6,rent:0}).end.difference,-9600);
check(scenario({down:20,pmi:1}).first.costs[4],0);
check(scenario({pmi:1}).first.costs[4],100);
// $100 per month until 24 payments bring the balance to 80%.
check(scenario({pmi:1}).end.rentFund,2400);
check(scenario({down:0,years:1,gain:-20,sale:5}).end.equity,-16800);
check(scenario({hoa:50,tax:1,insurance:100,extra:20,utility:90}).first.own,1360);
check(scenario({years:2,renter:20,hoa:200,inflation:5,rentGrowth:10}).end.rentFund,12*(180+89));

// ZIP source checks include leading zeroes, unpaired benchmarks and low sample size.
const {sale,rentFY2027,hoaDuesAndCount,taxRates2024,mortgage}=housingData;
assert.equal(Object.keys(taxRates2024).length,51);
assert.equal(Object.keys(hoaDuesAndCount).length,30);
assert.equal(Object.keys(sale.prices).length,140);
assert.equal(Object.keys(rentFY2027).length,7257);
assert.equal(rentFY2027['02116'],4130);
assert.equal(hoaDuesAndCount['92171'],undefined);
assert.equal(lookup('92101').state,'CA');
for(const state of states)assert.ok(taxRates2024[state]>0);
for(const [z,price] of Object.entries(sale.prices))assert.ok(price>0 && rentFY2027[z]>0,z);
for(const [z,rent] of Object.entries(rentFY2027))assert.ok(index.has(z)&&rent>0,z);
for(const [z,[fee,n]] of Object.entries(hoaDuesAndCount))assert.ok(lookup(z).state==='CA' && n>=3 && fee>0,z);

const defaults={rent:rentFY2027['92101'],price:sale.prices['92101'],tax:1,hoa:hoaDuesAndCount['92101'][0]};
const sdHome={...neutral,...defaults,term:30,down:20,rate:mortgage.percent,closing:3,pmi:.5,
  roi:4,years:7,inflation:2,insurance:125,utility:200,renter:20,rentGrowth:3,gain:3,sale:5};
const sd=housing(sdHome);
check(sd.start,159767.66);
check(sd.first.own,5578.75);
check(sd.first.rent,4110);
check(sd.first.paid,436.97);
check(sd.end.balance,508150.91);
check(sd.end.equity,303455.03);
check(sd.end.rentFund,326736.70);
check(sd.end.difference,-23281.67);
check(sd.end.breakEvenRent,4311.42);
for(const roi of [-5,0,4,8])for(const years of [1,7,15,30]){
  const a={...sdHome,roi,years,term:15};
  const result=housing(a);
  const p=result.end.breakEvenRent;
  check(housing({...a,rent:p}).end.difference,0,1e-5);
  assert.ok(housing({...a,rent:p+1}).end.difference>0);
  for(const row of result.years){
    const months=12*Math.min(row.year,a.term);
    check(row.balance,result.principal+row.interest-months*result.pi,1e-5);
    check(row.owner,row.value*(1-a.sale/100)-row.balance+row.buyFund,1e-5);
  }
}
const csv=housing.csv({a:sdHome,r:sd,z:'92101',state:'CA',defaults,data:housingData});
assert.ok(csv.includes('https://www.redfin.com/zipcode/92101/housing-market'));
assert.ok(csv.includes('"first_principal","436.97"'));
assert.ok(csv.endsWith('"326736.70","-23281.67","269611.31","4311.42"'));
assert.doesNotMatch(csv,/NaN|undefined|Infinity/);
console.log('Passed housing data, monthly costs, mortgage payoff, PMI, equity, investments, break-even rent and CSV checks.');

// Exercise each ZIP fallback independently and reconcile totals to the SQL view.
const prefixes=new Set([...index.keys()].map(z=>z.slice(0,3)));
assert.equal(prefixes.size,911);
assert.deepEqual([...prefixes].filter(z=>!lookup(z)).sort(),['063','205','739','834']);
assert.equal(lookup('921').utility,'SDG&E');
assert.equal(lookup('021').state,'MA');
assert.equal(lookup('000'),null);
const ref=z=>housing.lookup(z,lookup(z)?.state,index,housingData);
const region=ref('921');
assert.deepEqual([region.rent,region.rentCount,region.price,region.priceCount],[2820,74,944264,32]);
assert.equal(region.hoa,0);
assert.equal(ref('919').price,809583.5);
assert.equal(ref('92101').hoa,899);
assert.equal(ref('063').rentTier,'missing');
assert.equal(ref('00000').priceTier,'missing');
assert.equal(ref('92101').rentTier,'ZIP');
assert.equal(ref('92101').priceTier,'ZIP');
const coverage={rent:{},price:{}};
for(const z of index.keys()){
  const local=ref(z);
  for(const k of ['rent','price']){
    const level=local[k+'Tier'];
    assert.ok(local[k]>0);
    if(level==='Prefix')assert.ok(local[k+'Count']>=3);
    if(level==='State')assert.equal(local[k],housingData.stateReference[lookup(z).state][k==='rent'?0:1]);
    coverage[k][level]=(coverage[k][level]||0)+1;
  }
}
assert.deepEqual(coverage,{rent:{State:28482,Prefix:5950,ZIP:7257},price:{State:41301,Prefix:248,ZIP:140}});
const geoCsv=housing.csv({a:sdHome,r:sd,z:'921',state:'CA',defaults:region,data:housingData});
assert.ok(geoCsv.includes('"price_zip_count","32"')&&geoCsv.includes('"rent_geography","Prefix"'));
assert.ok(!geoCsv.includes('zipcode/921/'));
const stateOnly=ref('123');
assert.equal(stateOnly.priceTier,'State');
assert.equal(housing.reference('price','123',stateOnly,housingData),housingData.sources.statePrice);
assert.deepEqual([d.gas.length,d.hybrid.length,d.ev.length],[22,21,17]);
assert.equal(new Set([...d.gas,...d.hybrid,...d.ev].map(c=>c[4])).size,60);
for(const [i,kind] of ['gas','hybrid','ev'].entries())for(const v of d[kind]){
  const fleet=cars.slice();fleet[i]=v;
  const costs=estimate({cars:fleet,split:true}).rows[i].costs;
  const daily=(15/v[1]+25/v[2])*(i===2?33.7*trip.power:trip.gas);
  [1,5,250/12,250].forEach((factor,j)=>check(costs[j],daily*factor));
}
console.log('Checked 907 usable prefixes, 4 shared prefixes, all housing fallbacks and 60 vehicles.');

const {performance:market,marketCSV}=require('./dist/stocks/model.js');
const history=require('./dist/stocks/returns.json');
const stock=name=>history.rows.find(r=>r[0]===name);
assert.equal(new Set(history.rows.map(r=>r[0])).size,92);
assert.equal(history.through,2025);
assert.equal(market(stock('MSFT'),40),null);
assert.equal(market(stock('AAPL'),50),null);
assert.equal(market(stock('V'),20),null);
assert.equal(market(stock('AAPL'),10).losses,2);
assert.equal(market(stock('AAPL'),10).cagr.toFixed(2),'27.62');
assert.equal(market(stock('SP500'),20).worstYear,2008);
assert.deepEqual([10,20,30,40,50].map(y=>market(stock('SP500'),y).cagr.toFixed(2)),['14.82','11.00','10.35','11.47','12.04']);
const toy=market(['TEST','Example',2024,[50,-50]],2,100);
check(toy.mean,0);check(toy.value,75);check(toy.cagr,100*(Math.sqrt(.75)-1));
assert.throws(()=>market(stock('KO'),10,0));
for(const row of history.rows){
  assert.ok(row[4].startsWith('https://'));
  assert.equal(row[2]+row[3].length,2026);
  for(const y of history.periods){
    const s=market(row,y,2500);
    if(!s){assert.ok(row[3].length<y);continue;}
    assert.equal(s.growth.length,y+1);
    check(s.cagr,100*Math.expm1(row[3].slice(-y).reduce((a,r)=>a+Math.log1p(r/100),0)/y));
    check(s.value/2500,market(row,y,1).value,1e-6);
  }
}
const stockExport=marketCSV(history,10000);
assert.equal(stockExport.split('\r\n').length,669);
assert.doesNotMatch(stockExport,/Infinity|undefined|NaN/);
console.log('Verified 668 complete market comparisons, missing periods, compounding and CSV.');

// A real route for each year, category and trim, including all four periods.
const otherYears=require('./dist/commute/years.json');
const vehicles=new Set();
for(const [year,models] of Object.entries({...otherYears,'2025':d})){
  if(year!=='2025')assert.ok(models.source.toLowerCase().endsWith('feg'+year+'.pdf'));
  for(const [i,k] of ['gas','hybrid','ev'].entries()){
    assert.ok(models[k].length>0);
    for(const row of models[k]){
      const fleet=cars.slice();fleet[i]=row;
      vehicles.add([year,k,row[0]].join('|'));
      for(const split of [true,false]){
        const got=estimate({cars:fleet,split}).rows[i];
        const units=split?15/row[1]+25/row[2]:40/row[3];
        const daily=units*(i===2?33.7*trip.power:trip.gas);
        [1,5,250/12,250].forEach((days,j)=>check(got.costs[j],daily*days,1e-7));
      }
    }
  }
}
assert.equal(vehicles.size,604);
const mapData=require('./dist/map.json');
assert.equal(new Set(mapData.pins.map(p=>p[0])).size,156);
for(const [zip,city,state,x,y] of mapData.pins){
  assert.equal(lookup(zip).state,state);
  assert.ok(city && x>=50 && x<=950 && y>=60 && y<=560,zip);
}
assert.equal(Object.keys(housingData.sizes).length,6944);
for(const [zip,{values,source}] of Object.entries(housingData.sizes)){
  assert.ok(index.has(zip)&&source.startsWith('https://'));
  assert.equal(values.length,5);
  assert.ok(values.every(n=>Number.isInteger(n)&&n>0));
  assert.equal(values[2],ref(zip).rent);
}
const spanishHousing=housing.csv({a:sdHome,r:sd,z:'92101',state:'CA',defaults,data:housingData,es:true});
assert.match(spanishHousing,/venta_neta/);
const studio={...sdHome,rent:housingData.sizes['92101'].values[0]};
for(const es of [true,false]){
  const exportStudio=housing.csv({a:studio,r:housing(studio),z:'92101',state:'CA',
    defaults,data:housingData,bedrooms:0,es});
  assert.ok(exportStudio.includes(es?'"recámaras_estudio_es_cero","0"':'"bedrooms_studio_is_zero","0"'));
  assert.ok(exportStudio.includes(housingData.sizes['92101'].source));
  assert.ok(exportStudio.includes(es?'"renta_HUD_elegida_2027","3180"':'"selected_HUD_rent_FY2027","3180"'));
}
assert.match(spanishHousing,/primer_mes_compra/);
assert.match(marketCSV(history,1000,2020,true),/último_año/);
assert.equal(market(stock('SP500'),100,1,2024),null);
check(market(stock('SP500'),100,1).growth.length,101);
for(let year=1935;year<=2025;year++){
  const r=market(stock('SP500'),10,1,year);
  const rates=stock('SP500')[3].slice(year-1935,year-1925);
  check(r.value,rates.reduce((n,v)=>n*(1+v/100),1),1e-9);
}
const choices=require('./dist/lab/model.js');
check(choices.raise(5000,30,200,50).monthly,41.67);
check(choices.raise(5000,30,200,50).annual,500);
check(choices.raise(5000,30,0,50).threshold,241.67);
assert.ok(choices.raise(5000,30,300,50).monthly<0);
check(choices.spending(5,20,400,300).difference,0);
check(choices.wait(10000,4,4).delta,0);
assert.ok(choices.wait(10000,-4,4).delta<0);
assert.ok(choices.wait(10000,9,4).delta>0);
check(choices.purchase(400000,0,0,2000,1000).delta,36000);
check(choices.purchase(400000,4,4,1000,1000).delta,0);
assert.ok(choices.purchase(400000,-3,4,2000,1800).delta<0);
console.log('Passed fleet, map, five rent sizes, Spanish CSV, all 91 index decades and four budget scenarios.');

// Bilingual case-study release. Public examples are inputs, never visitor records.
{
 const M=require('./dist/metrics.js');
 const prices=require('./dist/housing/history.js');
 const wages=require('./dist/pay/wages.json');
 const cpi=require('./dist/stocks/cpi.js');
 const results=require('./dist/sql/examples.json');
 assert.equal(Object.keys(prices.states).length,51);
 assert.equal(Object.keys(prices.prefix).length,109);
 for (const [prefix,[v,st]] of Object.entries(prices.prefix)){
   assert.match(prefix,/^\d{3}$/);
   assert.ok(v>-100 && prices.states[st]);
   assert.equal(M.history(prefix,st,prices).label,prefix+'xx');
 }
 check(M.history('92101','CA',prices).annual,7.064275);
 assert.equal(M.history('92101','NY',prices).label,'NY');
 assert.equal(M.history('00000','XX',prices).label,'US');
 const comp=M.compareHouse(housing,sdHome,1500,0);
 assert.equal(comp.first,10);
 assert.equal(comp.months,93);
 check(comp.deposit,450600.03);
 check(comp.end.value,1686078.46);
 check(comp.end.equity,1601774.53);
 check(comp.end.owner,1903896.75);
 check(comp.end.rentFund,889070.28);
 check(comp.gap('years',7),-23281.67);
 check(comp.gap('years',30),1014826.46);
 assert.ok(comp.gap('gain',2)<comp.gap('gain',3));
 assert.ok(comp.gap('rate',6.21)>comp.gap('rate',7.21));
 assert.equal(M.compareHouse(housing,sdHome,0,0).months,null);
 assert.equal(M.compareHouse(housing,sdHome,0,200000).months,0);
 assert.equal(M.compareHouse(housing,{...neutral,rent:1,hoa:50},1,0).first,null);
 assert.equal(M.compareHouse(housing,{...neutral,rent:0},1,0).first,1);
 const extra=M.quicker(30000,60,7.54,700-payment(30000,60,7.54),payment(30000,60,7.54));
 assert.equal(extra.saved,9);check(extra.interest,5061.53);
 assert.equal(M.quicker(12000,12,0,500,1000).months,8);
 assert.equal(M.quicker(12000,12,0,20000,1000).months,1);
 assert.equal(M.quicker(30000,60,7.54,0,payment(30000,60,7.54)).saved,0);
 assert.equal(M.payback(2000,400),5);
 assert.equal(M.payback(3000,-100),null);
 assert.equal(M.payback(0,0),0);
 assert.equal(Object.keys(cpi).length,101);
 const r=M.risk(market(stock('SP500'),10),cpi);
 check(r.real,11.26285);check(r.drop,-18.11);
 assert.deepEqual([r.peak,r.trough,r.recovery],[2021,2022,1]);
 const path=returns=>M.risk(market(['T','T',2026-returns.length,returns],returns.length),cpi);
 assert.equal(path([-50,25]).recovery,null);
 assert.equal(path([-50,0,100]).recovery,2);
 assert.equal(path([25,25]).drop,0);
 check(path([25,-20,-25]).drop,-40);
 for(const row of history.rows)for(const n of history.periods){
   const a=market(row,n);
   if(a)assert.ok(Number.isFinite(M.risk(a,cpi).real));
 }
 assert.equal(Object.keys(wages.jobs).length,132);
 const finder=require('./dist/pay/search.js');
 for(const [term,code] of Object.entries({
   'RN':'29-1141', nurse:'29-1141', 'ENFERMERÍA':'29-1141', enfermera:'29-1141',
   'business analyst':'13-1111', '15-1252':'15-1252', 'heavy truck driver':'53-3032',
   'software developer':'15-1252', electricista:'47-2111', 'doctor':'29-1215'
 })) assert.equal(finder.rank(wages.jobs,term,true)[0]?.code,code,term);
 assert.deepEqual(finder.rank(wages.jobs,"truck driver").map(r=>r.code).sort(),["53-3032","53-3033"]);
 assert.ok(finder.rank(wages.jobs,"maestra").length>=3);
 assert.ok(finder.rank(wages.jobs,"analista de datos").length>=2);
 assert.equal(finder.rank(wages.jobs,"xxyyzz").length,0);
 assert.equal(finder.rank(wages.jobs,"",true).length,132);
 for(const [code,job] of Object.entries(wages.jobs)){
   assert.ok(job.us&&job.states.CA&&job.names.length===2&&job.sourceTitle,code);
   for(const name of job.names)assert.ok(finder.rank(wages.jobs,name).some(r=>r.code===code),name);
 }
 for(const age of [0,15,25.2,101,NaN])assert.equal(finder.ageBand(wages.age,age),null);
 for(const [age,range,weekly] of [[16,"16–19",682],[19,"16–19",682],[20,"20–24",802],[34,"25–34",1173],[65,"65+",1165]])assert.deepEqual(finder.ageBand(wages.age,age),{range,weekly});
 console.log("Checked bilingual occupation search, 132 jobs, age bands and missing matches");
 const sanDiego=lookup('92101');
 const rn=M.wages(wages.jobs['29-1141'],sanDiego);
 assert.deepEqual([rn.values[2],rn.state[2],rn.us[2]],[139520,140270,97550]);
 const analyst=M.wages(wages.jobs['13-1111'],sanDiego);
 assert.equal(analyst.values[2],101190);
 assert.equal(M.wages(wages.jobs['13-1111'],{state:'CA',region:'unknown',name:'California'}).values[2],101460);
 assert.equal(M.wages(wages.jobs['13-1111'],{state:'XX',region:'unknown'}).values[2],101860);
 for(const job of Object.values(wages.jobs))for(const row of [job.us,...Object.values(job.states),...Object.values(job.areas).flat().map(r=>r.slice(1))]){
   assert.equal(row.length,5);
   assert.ok(row.every((x,i)=>x>0&&(!i||x>=row[i-1])));
 }
 assert.equal(results.housing.output,'$1,686,078 / $450,600');
 assert.equal(results.pay.output,'$101,190 / −$670');
 assert.equal(results.loans.output,'51 / $5,061.53');
 assert.equal(results.lab.output,'$41.67');
 console.log('Passed housing sensitivity, historical growth, salary fallback, repayment, energy payback, inflation and drawdown tests.');
}

// The menu must not invent a premium for specialties with the same SOC.
{
 const groups=require('./dist/pay/catalog.json'),jobs=require('./dist/pay/wages.json').jobs;
 const rows=Object.values(groups).flatMap(g=>g.options);
 assert.equal(Object.keys(groups).length,143);
 assert.equal(rows.length,228);
 assert.equal(new Set(rows.map(r=>r[0])).size,132);
 for(const [code,en,es] of rows)assert.ok(jobs[code]&&en&&es);
 assert.equal(groups['29-1141'].options[1][0],groups['29-1141'].options[2][0]);
 assert.equal(groups.analyst.options[0][1],'Business analyst');
 const d=require('./dist/pay/tax.json'),T=require('./dist/pay/taxes');
 const ca=T.calculate(d,'CA',100000);
 check(ca.ss,6200);check(ca.medicare,1450);check(ca.federal,13170);
 check(ca.income,4910.86);check(ca.net,72969.14);assert.equal(ca.city,0);
 assert.equal(T.calculate(d,'TX',100000).city,null);
 check(T.calculate(d,'NY',20000,'nyc').city,369.36);
 check(T.calculate(d,'PA',100000,'phil').city,3737.5);
 check(T.calculate(d,'NJ',90000,'other',2.5).city,2250);
 check(T.calculate(d,'FL',250000).ss,11439);
 check(T.calculate(d,'TX',250000).medicare,4075);
 for(const st of Object.keys(d.states)){
   for(const amount of [0,40000,100000,250000]){
    const v=T.calculate(d,st,amount);
    assert.ok(v.net>=0&&v.net<=amount&&v.average>=0);
   }
 }
 const history=require('./dist/stocks/returns.json').rows.find(r=>r[0]==='SP500')[3];
 const x=housing.indexCase({...sdHome,years:30},history);
 check(x.rate,10.35362375,1e-7);
 check(x.end.breakEvenRent,5048.87);
 check(housing({...sdHome,years:30}).end.breakEvenRent,3072.31);
 check(x.end.difference,-2748959.84);
 assert.ok(!csv.includes('maintenance'));
 assert.throws(()=>housing.indexCase(sdHome,[1]));
 console.log('Passed profession mapping, all 50 state scenarios plus DC, local tax, payroll and stock sensitivity.');
}

// Money left on each path, including uneven historical returns.
{
 const full={...sdHome,years:30};
 const sp=require('./dist/stocks/returns.json').rows.find(row=>row[0]==='SP500');
 const replay=sp[3].slice(1996-sp[2],2026-sp[2]);
 assert.equal(replay.length,30);
 const result=housing(full,replay), end=result.end;
 check(result.first.own-result.first.rent,1468.75);
 check(end.rentFund,4527436.86);
 check(end.owner,2174642.17);
 check(end.renterDeposits,137504.37);
 check(end.upfrontFund,3069635.74);
 check(end.fromMonthly,1457801.12);
 check(end.breakEvenRent,4833.53);
 assert.equal(end.renterMonths,168);
 check(housing(full).end.rentFund,889070.28);
 check(housing(full).end.owner,1903896.75);
 for(const row of result.years){
   check(row.rentFund,result.start+row.renterDeposits+row.rentReturn);
   check(row.owner,row.equity+row.buyerDeposits+row.buyReturn);
   check(row.upfrontFund,result.start*replay.slice(0,row.year).reduce((v,r)=>v*(1+r/100),1));
   check(row.annualReturn,replay[row.year-1]);
   check(housing({...full,years:row.year,rent:row.breakEvenRent},replay).end.difference,0);
 }
 for(const [a,series] of [[full,replay],[full,null],[{...full,down:12,years:7},null],[{...full,term:15},replay]]){
   const lim=housing.mortgageLimit(a,series);
   assert.equal(lim.status,'within');
   const rerun=rate=>housing({...a,rate},series);
   check(lim.payment,rerun(lim.rate).pi);
   check(lim.allIn,rerun(lim.rate).first.own);
   assert.ok(rerun(lim.rate-.001).end.difference>0);
   assert.ok(rerun(lim.rate+.001).end.difference<0);
 }
 check(housing.mortgageLimit(full,replay).rate,4.3365,.0001);
 check(housing.mortgageLimit(full).payment,5256.79);
 assert.equal(housing.mortgageLimit({...full,down:100}).status,'cash');
 assert.equal(housing.mortgageLimit({...neutral,hoa:2000}).status,'below');
 assert.equal(housing.mortgageLimit({...neutral,rent:20000}).status,'above');
 const changes={...neutral,down:100,years:2,rent:0};
 check(housing(changes,[-50,100]).end.rentFund,120000);
 const ordered=arr=>housing({...changes,rent:1000},arr).end.buyFund;
 assert.ok(ordered([-50,100])>ordered([100,-50]));
 for(const rates of [[0],[-100,2],[NaN,1]])assert.throws(()=>housing(changes,rates));
 const report=housing.csv({a:full,r:result,z:'92101',state:'CA',defaults,data:housingData,es:true,replay});
 assert.match(report,/SP500_desde_1996/);
 assert.match(report,/valor_aportaciones_inquilino/);
 assert.ok(report.endsWith('"4833.53"'));
 assert.doesNotMatch(report,/NaN|undefined|Infinity/);
 const plan=calc(1,30000,60,7.54,0);
 check(plan.schedule.at(-1)[1]-plan.schedule.at(-1)[2],plan.interest);
 check(benchmark.installment,601.71);
 console.log('Passed household deposits, return order, break-even payments, interest, zero growth and Spanish exports.');
}
