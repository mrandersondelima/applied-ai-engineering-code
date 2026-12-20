// src/okr/scenarios.ts
import { select, type Initiative, type Weights } from './portfolio.js';

export function compareScenarios(inis: Initiative[], base: Weights, alternative: Weights, budget: number, people: number) {
  const a = select(inis, base, budget, people), b = select(inis, alternative, budget, people);
  const A = new Set(a.chosen.map(x => x.id)), B = new Set(b.chosen.map(x => x.id));
  return { enter: [...B].filter(x => !A.has(x)), leave: [...A].filter(x => !B.has(x)), stay: [...A].filter(x => B.has(x)), baseSpend: a.spend, altSpend: b.spend };
}
