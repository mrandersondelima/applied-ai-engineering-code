// src/fairness/reweighing.ts
export interface LabeledExample { group: string; label: 0 | 1 }

/** Weight per key `${group}|${label}`: P(group) * P(label) / P(group, label). Group names cannot contain '|'. */
export function reweighingWeights(rs: LabeledExample[]): Map<string, number> {
  const n = rs.length;
  if (n === 0) throw new Error('No examples');
  const cg = new Map<string, number>(), cy = new Map<number, number>(), cgy = new Map<string, number>();
  for (const r of rs) {
    if (r.group.includes('|')) throw new Error("A group name cannot contain '|'");
    cg.set(r.group, (cg.get(r.group) ?? 0) + 1);
    cy.set(r.label, (cy.get(r.label) ?? 0) + 1);
    const k = `${r.group}|${r.label}`;
    cgy.set(k, (cgy.get(k) ?? 0) + 1);
  }
  const weights = new Map<string, number>();
  for (const [k, c] of cgy) {
    const [g, y] = k.split('|');
    weights.set(k, ((cg.get(g)! / n) * (cy.get(Number(y))! / n)) / (c / n));
  }
  return weights;
}
