// src/multi/parallel.ts
import { runAgent, type Agent, type State, type Trace } from './base.js';
import { inBatches } from '../kit/resilience.js';

export interface ParallelResult { successes: { agent: string; patch: Partial<State> }[]; failures: { agent: string; error: string }[]; trace: Trace }

export async function parallel(agents: Agent[], state: State, o: { concurrency?: number; timeoutMs?: number; minSuccesses?: number } = {}): Promise<ParallelResult & { acceptable: boolean }> {
  const trace: Trace = []; const ac = new AbortController();
  const timer = o.timeoutMs ? setTimeout(() => ac.abort(), o.timeoutMs) : undefined;
  const results = await inBatches(agents, o.concurrency ?? agents.length, async a => {
    try { return { ok: true as const, agent: a.name, patch: await runAgent(a, state, trace, ac.signal) }; }
    catch (e) { return { ok: false as const, agent: a.name, error: (e as Error).message }; }          // one failure does not bring down the others
  });
  if (timer) clearTimeout(timer);
  const successes = results.filter(r => r.ok).map(r => ({ agent: r.agent, patch: (r as any).patch }));
  const failures = results.filter(r => !r.ok).map(r => ({ agent: r.agent, error: (r as any).error }));
  return { successes, failures, trace, acceptable: successes.length >= (o.minSuccesses ?? agents.length) };
}

/** Majority vote among normalized text answers. A tie => null (escalate to a human or another criterion). */
export function vote(answers: string[]): { winner: string | null; votes: Record<string, number> } {
  const norm = (s: string) => s.trim().toLowerCase(); const votes: Record<string, number> = {};
  for (const r of answers) votes[norm(r)] = (votes[norm(r)] ?? 0) + 1;
  const ranked = Object.entries(votes).sort((a, b) => b[1] - a[1]);
  if (!ranked.length || (ranked[1] && ranked[1][1] === ranked[0][1])) return { winner: null, votes };
  return { winner: ranked[0][0], votes };
}
