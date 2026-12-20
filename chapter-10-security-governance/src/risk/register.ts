// src/risk/register.ts
export type Level = 'low' | 'medium' | 'high' | 'critical';
export type Treatment = 'treat' | 'transfer' | 'avoid' | 'accept';

export interface Control { description: string; reducesProbability?: number; reducesImpact?: number }   // they reduce the scale by N points
export interface Risk {
  id: string; description: string; owner: string;
  probability: number; impact: number;            // 1 to 5, inherent
  controls: Control[]; treatment: Treatment;
}

const between1and5 = (n: number) => Number.isInteger(n) && n >= 1 && n <= 5;

export const score = (p: number, i: number): number => {
  if (!between1and5(p) || !between1and5(i)) throw new Error('Probability and impact must be integers from 1 to 5');
  return p * i;
};

export const level = (points: number): Level => (points <= 4 ? 'low' : points <= 9 ? 'medium' : points <= 15 ? 'high' : 'critical');

/** Residual risk: applies the controls' reductions, without going below 1 on either axis. */
export function residual(r: Risk) {
  const p = Math.max(1, r.probability - r.controls.reduce((s, c) => s + (c.reducesProbability ?? 0), 0));
  const i = Math.max(1, r.impact - r.controls.reduce((s, c) => s + (c.reducesImpact ?? 0), 0));
  const points = score(p, i);
  return { probability: p, impact: i, points, level: level(points) };
}

export const sortByResidual = (rs: Risk[]) => [...rs].sort((a, b) => residual(b).points - residual(a).points);

// Example: prompt injection in the assistant: p=4, i=4 -> 16 (critical).
// Controls: input/output filters (-1 on p), tools with least privilege (-1 on p and -1 on i).
// Residual: p=2, i=3 -> 6 (medium).
