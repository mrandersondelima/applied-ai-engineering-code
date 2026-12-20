// src/multi/supervisor.ts
import * as z from 'zod/v4';
import type { LLM } from '../llm.js';
import { Agent } from './agent.js';

const Decision = z.object({ next: z.string(), task: z.string().optional(), answer: z.string().optional() });

export async function supervise(llm: LLM, team: Agent[], goal: string, maxRounds = 6) {
  const board: string[] = [];
  const names = team.map(a => a.name);

  for (let round = 1; round <= maxRounds; round++) {
    const r = await llm.chat([
      { role: 'system', content: `You are the supervisor. Team:\n${team.map(a => `- ${a.name}: ${a.role}`).join('\n')}\nChoose the NEXT agent and its task, or finish. Respond with JSON ONLY: {"next":"<name or DONE>","task":"...","answer":"<final answer if DONE>"}.` },
      { role: 'user', content: `Goal: ${goal}\nWork done so far:\n${board.join('\n') || '(nothing)'}` }
    ]);
    const d = Decision.safeParse(JSON.parse(r.content.match(/\{[\s\S]*\}/)?.[0] ?? '{}'));
    if (!d.success) { board.push('[supervisor] invalid decision, try again'); continue; }
    if (d.data.next === 'DONE') return { response: d.data.answer ?? board.at(-1) ?? '', rounds: round, board };
    const agent = team.find(a => a.name === d.data.next);
    if (!agent) { board.push(`[supervisor] nonexistent agent: ${d.data.next}. Valid: ${names.join(', ')}`); continue; }
    const output = await agent.act(d.data.task ?? goal, board.join('\n'));
    board.push(`[${agent.name}] ${output}`);
  }
  return { response: 'Round limit reached.', rounds: maxRounds, board };
}
