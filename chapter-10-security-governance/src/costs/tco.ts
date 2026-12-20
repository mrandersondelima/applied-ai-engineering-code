// src/costs/tco.ts
export interface ModelPricing { inputPerMillion: number; outputPerMillion: number }

export function tokenCost(p: ModelPricing, inputTokens: number, outputTokens: number): number {
  if (inputTokens < 0 || outputTokens < 0) throw new Error('Tokens cannot be negative');
  return (inputTokens / 1_000_000) * p.inputPerMillion + (outputTokens / 1_000_000) * p.outputPerMillion;
}

export interface Profile { conversations: number; avgInputTokens: number; avgOutputTokens: number }

export function monthlyModelCost(p: ModelPricing, profile: Profile): number {
  return tokenCost(p, profile.conversations * profile.avgInputTokens, profile.conversations * profile.avgOutputTokens);
}

/** Cost with tiering: `smallFraction` of the conversations goes to the small model. */
export function costWithTiering(small: ModelPricing, large: ModelPricing, profile: Profile, smallFraction: number): number {
  if (smallFraction < 0 || smallFraction > 1) throw new Error('smallFraction must be between 0 and 1');
  return smallFraction * monthlyModelCost(small, profile) + (1 - smallFraction) * monthlyModelCost(large, profile);
}

export interface CostLine { name: string; usdPerMonth: number }
export const monthlyTotal = (lines: CostLine[]) => lines.reduce((s, l) => s + l.usdPerMonth, 0);

export function share(lines: CostLine[], name: string): number {
  const total = monthlyTotal(lines);
  const l = lines.find(x => x.name === name);
  if (!l) throw new Error(`Line not found: ${name}`);
  return total === 0 ? 0 : l.usdPerMonth / total;
}

export const returnOnInvestment = (benefit: number, cost: number): number => {
  if (cost <= 0) throw new Error('Cost must be positive');
  return (benefit - cost) / cost;
};

/** Months to recover the initial investment; Infinity if the monthly net is not positive. */
export function payback(initialInvestment: number, monthlyNet: number): number {
  return monthlyNet <= 0 ? Infinity : initialInvestment / monthlyNet;
}

export const expectedRiskCost = (monthlyProbability: number, impact: number) => monthlyProbability * impact;

/** The minimum resolution rate (0 to 1) for the benefit to cover the cost. It can exceed 1: not viable. */
export function breakEvenRate(totalMonthlyCost: number, conversations: number, valuePerConversation: number): number {
  const maximum = conversations * valuePerConversation;
  if (maximum <= 0) throw new Error('Maximum benefit must be positive');
  return totalMonthlyCost / maximum;
}
