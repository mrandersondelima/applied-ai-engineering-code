// src/multi/sequential.ts
import { apply, runAgent, type Agent, type State, type Reducers, type Trace } from './base.js';

export async function sequential(agents: Agent[], initial: State, o: { reducers?: Reducers; signal?: AbortSignal; stopOnError?: boolean } = {}) {
  let state = { ...initial }; const trace: Trace = []; const errors: { agent: string; error: string }[] = [];
  for (const a of agents) {
    if (o.signal?.aborted) { errors.push({ agent: a.name, error: 'cancelled' }); break; }
    try { state = apply(state, await runAgent(a, state, trace, o.signal), o.reducers); }
    catch (e) { errors.push({ agent: a.name, error: (e as Error).message }); if (o.stopOnError !== false) break; }
  }
  return { state, trace, errors, complete: errors.length === 0 };
}
