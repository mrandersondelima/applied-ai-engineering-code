// src/status/verify.ts
import type { FactPack } from './facts.js';

const nums = (t: string) => [...t.matchAll(/\d+(?:[.,]\d+)?/g)].map(m => m[0].replace(',', '.'));

export function allowedNumbers(p: FactPack): Set<string> {
  const s = new Set<string>(); const add = (v: unknown) => { for (const n of nums(String(v))) s.add(String(+n)); };
  JSON.stringify(p).replace(/\d+(?:\.\d+)?/g, m => { add(m); return m; });
  s.add(String(Math.round(p.indicators.probDeadline * 100))); s.add(String(Math.round(p.indicators.scopeGrowth * 100))); s.add(String(Math.round(p.indicators.spendOverPlan * 100))); s.add(String(Math.round(p.indicators.maxAllocation * 100)));
  s.add(String(p.delivered.reduce((a, i) => a + i.points, 0))); s.add(String(p.delivered.length));
  return s;
}

export function checkNarrative(text: string, p: FactPack) {
  const failures: string[] = []; const ok = allowedNumbers(p);
  for (const n of nums(text)) if (!ok.has(String(+n))) failures.push(`Number not in the pack: ${n}`);
  const mentioned = (needle: string) => text.toLowerCase().includes(needle.toLowerCase());
  for (const d of p.decisionsRequested) if (!mentioned(d.id) && !mentioned(d.question.slice(0, 25))) failures.push(`Decision request ${d.id} does not appear`);
  for (const r of p.topRisks.filter(r => r.level === 'critical')) if (!mentioned(r.id) && !mentioned(r.description.slice(0, 25))) failures.push(`Critical risk ${r.id} does not appear`);
  for (const m of p.milestones.filter(m => m.status === 'late' || m.status === 'at-risk')) if (!mentioned(m.name)) failures.push(`Milestone ${m.name} (${m.status}) does not appear`);
  return failures;
}
