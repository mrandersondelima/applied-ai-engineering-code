// src/operation/hosting.ts
/** Monthly volume above which the fixed cost of hosting falls below the alternative's variable cost (per thousand requests). */
export function breakEvenVolume(fixedMonthlyCost: number, costPerThousandAlternative: number): number {
  if (costPerThousandAlternative <= 0) throw new Error('The alternative cost must be positive');
  return Math.ceil((fixedMonthlyCost / costPerThousandAlternative) * 1000);
}
export const hostedCostPerThousand = (fixedMonthlyCost: number, requestsPerMonth: number) => (requestsPerMonth === 0 ? Infinity : (fixedMonthlyCost / requestsPerMonth) * 1000);
// breakEvenVolume(730, 6.1) = 119_673; hostedCostPerThousand(730, 400_000) = 1.825
