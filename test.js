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
