// src/multi/base.ts
export interface State { [key: string]: unknown }
export interface Agent {
  name: string; description: string;                                        // description used by supervisors to route
  run(state: Readonly<State>, signal?: AbortSignal): Promise<Partial<State> & { _next?: string; _end?: boolean }>;
}

/** Applies a patch to the state, with per-key combination rules (reducers). */
export type Reducers = Record<string, (current: unknown, incoming: unknown) => unknown>;
export const listReducer = (a: unknown, b: unknown) => [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])];

export function apply(state: State, patch: Partial<State>, reducers: Reducers = {}): State {
  const next: State = { ...state };
  for (const [k, v] of Object.entries(patch)) { if (k.startsWith('_')) continue; next[k] = reducers[k] ? reducers[k](state[k], v) : v; }
  return next;
}

export interface TraceEvent { agent: string; start: number; end: number; ok: boolean; error?: string }
export type Trace = TraceEvent[];

/** Runs an agent, measuring time and recording the result. */
export async function runAgent(a: Agent, state: State, trace: Trace, signal?: AbortSignal, now: () => number = Date.now) {
  const start = now();
  try { const p = await a.run(state, signal); trace.push({ agent: a.name, start, end: now(), ok: true }); return p; }
  catch (e) { trace.push({ agent: a.name, start, end: now(), ok: false, error: (e as Error).message }); throw e; }
}
