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
assert.equal(lookup('123'),null);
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
