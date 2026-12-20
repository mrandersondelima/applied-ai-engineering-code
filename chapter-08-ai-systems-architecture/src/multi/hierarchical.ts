// src/multi/hierarchical.ts
import type { LLM } from '../kit/llm.js';
import { supervisor } from './supervisor.js';
import type { Agent, State } from './base.js';

/** A whole team becomes ONE "agent" for the level above. */
export function team(name: string, description: string, llm: LLM, workers: Agent[], maxRounds = 4): Agent {
  return { name, description, async run(state: Readonly<State>) {
    const r = await supervisor({ llm, workers, goal: String(state.goal ?? ''), initial: { ...state }, maxRounds });
    return { ...r.state, [`stop_${name}`]: r.stopReason, [`cost_${name}`]: r.costUSD };
  } };
}
// Usage: supervisor({ llm, workers: [team('support', ..., llmA, [...]), team('logistics', ..., llmL, [...])], goal })
