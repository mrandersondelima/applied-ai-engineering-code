// src/simulation/strategies.ts
import { CATALOG, LEVELS, callCost, type Complexity, type Level, type Request } from './model.js';

export interface Context { rng: () => number; correlation: number }
export interface Outcome { levels: Level[]; costUSD: number; latencyMs: number; good: boolean }
export type Strategy = (r: Request, c: Context) => Outcome;

/** One call to a tier: cost, latency, and whether the answer is acceptable. The correlation decides whether the latent difficulty is reused. */
function callLevel(n: Level, r: Request, c: Context) {
  const p = CATALOG[n].pSuccess[r.complexity];
  const u = c.rng() < c.correlation ? r.u : c.rng();
  return { ok: u < p, costUSD: callCost(n, r.inputTokens, r.outputTokens), latencyMs: CATALOG[n].latencyMs };
}

export const single = (n: Level): Strategy => (r, c) => {
  const k = callLevel(n, r, c);
  return { levels: [n], costUSD: k.costUSD, latencyMs: k.latencyMs, good: k.ok };
};

const IDEAL: Record<Complexity, number> = { simple: 0, medium: 1, hard: 2 };

/** Router with a classification error: `underestimate` sends to the tier below the ideal; `overestimate`, to the one above. */
export const router = (o: { underestimate: number; overestimate: number }): Strategy => (r, c) => {
  let i = IDEAL[r.complexity];
  const x = c.rng();
  if (x < o.underestimate) i = Math.max(0, i - 1);
  else if (x < o.underestimate + o.overestimate) i = Math.min(LEVELS.length - 1, i + 1);
  return single(LEVELS[i])(r, c);
};

export interface Checker { acceptsGood: number; acceptsBad: number }     // P(accept | good answer) and P(accept | bad answer)
export const PERFECT_CHECKER: Checker = { acceptsGood: 1, acceptsBad: 0 };

/** Cascade: tries the cheapest tier and escalates when the checker rejects. The last tier is accepted without verification. */
export const cascade = (o: { checker: Checker; levels?: Level[] }): Strategy => (r, c) => {
  const levels = o.levels ?? LEVELS;
  const used: Level[] = []; let costUSD = 0, latencyMs = 0, good = false;
  for (let i = 0; i < levels.length; i++) {
    const k = callLevel(levels[i], r, c);
    used.push(levels[i]); costUSD += k.costUSD; latencyMs += k.latencyMs; good = k.ok;
    if (i === levels.length - 1) break;
    const accepts = c.rng() < (k.ok ? o.checker.acceptsGood : o.checker.acceptsBad);
    if (accepts) break;
  }
  return { levels: used, costUSD, latencyMs, good };
};
