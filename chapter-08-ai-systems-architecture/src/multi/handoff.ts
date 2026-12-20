// src/multi/handoff.ts
import type { Agent, State } from './base.js';

export interface HandoffResult { state: State; path: string[]; stopReason: 'end' | 'max-handoffs' | 'cycle' | 'missing-target' }

/** Each agent returns _next (another agent) or _end. Controls cycles and limits. */
export async function withHandoff(agents: Agent[], initial: string, initialState: State, maxHandoffs = 5): Promise<HandoffResult> {
  const byName = new Map(agents.map(a => [a.name, a])); let current = initial, state = { ...initialState }; const path: string[] = []; const pairs = new Set<string>();
  for (let n = 0; n <= maxHandoffs; n++) {
    const a = byName.get(current); if (!a) return { state, path, stopReason: 'missing-target' };
    path.push(current);
    const p = await a.run(state);
    const { _next, _end, ...rest } = p; state = { ...state, ...rest, handoffHistory: [...((state.handoffHistory as string[]) ?? []), current] };
    if (_end || !_next) return { state, path, stopReason: 'end' };
    const pair = `${current}>${_next}`; if (pairs.has(pair)) return { state, path, stopReason: 'cycle' }; pairs.add(pair);          // A>B twice = back-and-forth
    current = _next;
  }
  return { state, path, stopReason: 'max-handoffs' };
}
