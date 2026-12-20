// src/okr/portfolio.ts
export interface Initiative { id: string; name: string; scores: { alignment: number; value: number; risk: number; urgency: number; effort: number }; cost: number; personMonths: number; objectives: string[]; dependsOn?: string[] }
export type Weights = Record<keyof Initiative['scores'], number>;

export function score(i: Initiative, weights: Weights): number {
  const sum = Object.values(weights).reduce((s, v) => s + v, 0); if (Math.abs(sum - 1) > 1e-9) throw new Error(`The weights must add up to 1 (they add up to ${sum})`);
  for (const [k, v] of Object.entries(i.scores)) if (v < 1 || v > 5) throw new Error(`Score outside 1..5 in ${i.id}.${k}`);
  return +(Object.entries(weights).reduce((s, [k, p]) => s + p * i.scores[k as keyof Initiative['scores']], 0)).toFixed(2);
}

/** Selects initiatives by descending score until budget and capacity run out, respecting dependencies. */
export function select(initiatives: Initiative[], weights: Weights, budget: number, availablePersonMonths: number) {
  const scored = initiatives.map(i => ({ i, score: score(i, weights) })).sort((a, b) => b.score - a.score || a.i.cost - b.i.cost);
  const chosen: typeof scored = [], deferred: { id: string; reason: string }[] = []; let spend = 0, people = 0;
  const ids = new Set<string>();
  for (const p of scored) {
    const missing = (p.i.dependsOn ?? []).filter(d => !ids.has(d));
    if (missing.length) { deferred.push({ id: p.i.id, reason: `depends on ${missing.join(', ')} (not selected)` }); continue; }
    if (spend + p.i.cost > budget) { deferred.push({ id: p.i.id, reason: 'exceeds the budget' }); continue; }
    if (people + p.i.personMonths > availablePersonMonths) { deferred.push({ id: p.i.id, reason: 'exceeds the capacity' }); continue; }
    chosen.push(p); spend += p.i.cost; people += p.i.personMonths; ids.add(p.i.id);
  }
  return { chosen: chosen.map(p => ({ id: p.i.id, name: p.i.name, score: p.score })), deferred, spend, personMonths: people };
}
