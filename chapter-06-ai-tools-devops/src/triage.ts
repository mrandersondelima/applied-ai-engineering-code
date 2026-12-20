// src/triage.ts
import type { Finding } from './findings.js';

export interface ServiceContext { name: string; exposed: boolean; sensitiveData: boolean; environment: 'prod' | 'staging' | 'dev' }

/** Deterministic scoring. The AI does not decide the priority; it only explains and writes. */
export function score(a: Finding, ctx: ServiceContext, kev: Set<string>, epss: Map<string, number>): number {
  const base = { CRITICAL: 40, HIGH: 25, MEDIUM: 10, LOW: 2 }[a.severity];
  let s = base;
  if (kev.has(a.id)) s += 40;                              // already exploited in practice
  s += Math.round((epss.get(a.id) ?? 0) * 30);              // probability of exploitation (0 to 1)
  if (ctx.exposed) s += 15;
  if (ctx.sensitiveData) s += 10;
  if (ctx.environment !== 'prod') s -= 15;
  if (a.fix) s += 5;                                       // a fix is available: actionable
  return s;
}

export function prioritize(findings: Finding[], ctx: ServiceContext, kev: Set<string>, epss: Map<string, number>) {
  const seen = new Set<string>();
  return findings
    .filter(a => { const k = `${a.id}|${a.resource}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .map(a => ({ a, points: score(a, ctx, kev, epss) }))
    .sort((x, y) => y.points - x.points);
}
