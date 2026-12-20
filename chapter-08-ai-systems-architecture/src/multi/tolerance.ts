// src/multi/tolerance.ts
import { withRetry, withTimeout } from '../kit/resilience.js';
import type { Agent, State } from './base.js';

/** Wraps an agent with a timeout, retry, and an optional substitute. */
export function resilient(primary: Agent, o: { timeoutMs?: number; attempts?: number; fallback?: Agent } = {}): Agent {
  return { name: primary.name, description: primary.description, async run(state: Readonly<State>) {
    try { return await withRetry(() => withTimeout(signal => primary.run(state, signal), o.timeoutMs ?? 20_000), { attempts: o.attempts ?? 2 }); }
    catch (e) {
      if (!o.fallback) throw e;
      const p = await o.fallback.run(state);
      return { ...p, [`degraded_${primary.name}`]: true, [`reason_${primary.name}`]: (e as Error).message };           // marks that there was a degradation
    }
  } };
}
