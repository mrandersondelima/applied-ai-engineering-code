// src/explainability/logistic.ts
export interface LogisticModel { intercept: number; coef: Record<string, number> }
export type Instance = Record<string, number>;

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

export function logit(m: LogisticModel, x: Instance): number {
  let z = m.intercept;
  for (const [k, b] of Object.entries(m.coef)) {
    if (!(k in x)) throw new Error(`Missing attribute: ${k}`);
    z += b * x[k];
  }
  return z;
}
export const probability = (m: LogisticModel, x: Instance) => sigmoid(logit(m, x));

export interface Contribution { feature: string; value: number; contribution: number }

/** The contribution of each attribute relative to a reference profile (for example, the base average). Sorted by absolute impact. */
export function contributions(m: LogisticModel, x: Instance, reference: Instance): Contribution[] {
  return Object.entries(m.coef)
    .map(([k, b]) => ({ feature: k, value: x[k], contribution: b * (x[k] - reference[k]) }))
    .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
}

/** The N main reasons that push IN THE DIRECTION of the negative decision (a positive contribution to the risk). */
export const mainReasons = (m: LogisticModel, x: Instance, ref: Instance, n = 2) =>
  contributions(m, x, ref).filter(c => c.contribution > 0).slice(0, n);

export interface FeatureLimit { min: number; max: number; integer?: boolean; actionable: boolean }
export interface Counterfactual { feature: string; from: number; to: number; actionable: boolean }

/** The MINIMUM change in ONE attribute to take the logit to the target (by default 0, that is, probability 0.5). Discards what falls outside the attribute's limits. */
export function singleCounterfactuals(m: LogisticModel, x: Instance, limits: Record<string, FeatureLimit>, targetLogit = 0): Counterfactual[] {
  const z = logit(m, x);
  if (z <= targetLogit) return [];
  const output: Counterfactual[] = [];
  for (const [k, b] of Object.entries(m.coef)) {
    const lim = limits[k];
    if (b === 0 || !lim) continue;
    let next = x[k] - (z - targetLogit) / b;
    if (lim.integer) next = b > 0 ? Math.floor(next) : Math.ceil(next);
    if (next < lim.min || next > lim.max) continue;
    output.push({ feature: k, from: x[k], to: next, actionable: lim.actionable });
  }
  return output.sort((a, b) => Number(b.actionable) - Number(a.actionable) || Math.abs(a.to - a.from) - Math.abs(b.to - b.from));
}

const TEXTS: Record<string, string> = {
  late_12m: 'late payments in the last 12 months',
  utilization: 'high use of the credit limit',
  income_k: 'the stated income',
  years: 'a short time as a customer'
};
export function denialMessage(reasons: Contribution[]): string {
  const motives = reasons.map(r => TEXTS[r.feature] ?? r.feature);
  if (motives.length === 0) return 'Your application could not be approved at this time.';
  return `Your application could not be approved. The factors that weighed most were: ${motives.join(' and ')}. You can ask for a review by a person through our customer service.`;
}
