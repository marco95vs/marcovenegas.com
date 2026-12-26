// Nominal annual percentage rates, compounded monthly. Amounts are in USD.
// Keep full precision until display. No personal data, network or storage.
function payment(principal, months, annualPercent) {
  const rate = annualPercent / 1200;
  if (rate === 0) return principal / months;
  return principal * rate / -Math.expm1(-months * Math.log1p(rate));
}

function calc(mode, principal, months, loanRate, otherRate) {
  // Mode 0 compares loans. Modes 1 and 2 compare investing now with
  // investing each month after a cash purchase or immediate debt payoff.
  const compareRates = mode === 0;
  const installment = payment(principal, months, loanRate);
  const alternative = compareRates ? payment(principal, months, otherRate) : 0;
  const schedule = [[0,0,0]];
  let balance = principal, secondBalance = principal;
  let interest = 0, secondInterest = 0;
  let monthlyFund = 0, lumpSumFund = principal;
  const growth = 1 + otherRate / 1200;
  for (let month = 1; month <= months; month++) {
    const charge = balance * loanRate / 1200;
    interest += charge;
    balance = month === months ? 0 : balance + charge - installment;
    if (compareRates) {
      const secondCharge = secondBalance * otherRate / 1200;
      secondInterest += secondCharge;
      secondBalance += secondCharge - alternative;
      schedule.push([month, interest, secondInterest]);
    } else {
      // Equal starting cash and monthly budgets. The asset cancels out.
      monthlyFund = monthlyFund * growth + installment;
      lumpSumFund *= growth;
      schedule.push([month, monthlyFund, lumpSumFund - balance]);
    }
  }
  return {installment, alternative, interest, secondInterest, schedule};
}
if (typeof module !== 'undefined') module.exports = {payment, calc};
