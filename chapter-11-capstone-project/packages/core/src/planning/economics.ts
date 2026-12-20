// packages/core/src/planning/economics.ts
export interface Plan { monthlyPrice: number; questions: number; pages: number }
export interface Assumptions {
  questionInputTokens: number; questionOutputTokens: number;
  inputPricePerMillion: number; outputPricePerMillion: number; embeddingPricePerMillion: number;
  tokensPerPage: number; paymentFee: number; supportUsd: number;
  platformFixedCost: number; activeTenants: number;
}

export function costPerQuestion(p: Assumptions): number {
  return (p.questionInputTokens / 1e6) * p.inputPricePerMillion + (p.questionOutputTokens / 1e6) * p.outputPricePerMillion;
}

export function economicsPerTenant(plan: Plan, p: Assumptions) {
  if (p.activeTenants <= 0) throw new Error('activeTenants must be positive');
  const questions = plan.questions * costPerQuestion(p);
  const indexing = (plan.pages * p.tokensPerPage / 1e6) * p.embeddingPricePerMillion;
  const payment = plan.monthlyPrice * p.paymentFee;
  const variableCost = questions + indexing + payment + p.supportUsd;
  const contribution = plan.monthlyPrice - variableCost;
  const allocatedFixed = p.platformFixedCost / p.activeTenants;
  const margin = contribution - allocatedFixed;
  return { variableCost, contribution, allocatedFixed, margin, marginPercent: margin / plan.monthlyPrice };
}

export function tenantsForBreakEven(contribution: number, fixedCost: number): number {
  if (contribution <= 0) return Infinity;
  return Math.ceil(fixedCost / contribution);
}

export const ltv = (monthlyContribution: number, monthlyChurn: number) => {
  if (monthlyChurn <= 0) throw new Error('churn must be positive');
  return monthlyContribution / monthlyChurn;
};
