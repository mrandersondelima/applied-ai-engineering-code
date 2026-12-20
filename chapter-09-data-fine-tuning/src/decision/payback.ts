// src/decision/payback.ts
export interface CostProfile { inputTokens: number; outputTokens: number; inputUSDperM: number; outputUSDperM: number }
export const costPerRequest = (c: CostProfile) => (c.inputTokens * c.inputUSDperM + c.outputTokens * c.outputUSDperM) / 1_000_000;

export function paybackAnalysis(current: CostProfile, tuned: CostProfile, monthlyVolume: number, investmentUSD: number) {
  const diffPerRequest = costPerRequest(current) - costPerRequest(tuned);
  const monthlySavingsUSD = diffPerRequest * monthlyVolume;
  return {
    currentMonthlyCostUSD: costPerRequest(current) * monthlyVolume,
    tunedMonthlyCostUSD: costPerRequest(tuned) * monthlyVolume,
    monthlySavingsUSD,
    monthsToPayback: monthlySavingsUSD > 0 ? investmentUSD / monthlySavingsUSD : Infinity,
    /** Monthly volume needed to recover the investment in 12 months. */
    volumeForPaybackIn12Months: diffPerRequest > 0 ? investmentUSD / 12 / diffPerRequest : Infinity
  };
}
// const current = { inputTokens: 2000, outputTokens: 80, inputUSDperM: 3, outputUSDperM: 15 };
// const tuned = { inputTokens: 250, outputTokens: 80, inputUSDperM: 0.3, outputUSDperM: 1.2 };
// paybackAnalysis(current, tuned, 1_000_000, 6050) -> savings 7029/month, payback ~0.86 months, break-even volume ~71,700/month
