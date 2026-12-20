// src/agent.ts
import type { LLM, Msg } from './llm.js';
import { Toolbox } from './tools.js';

export interface Options { maxSteps?: number; maxTokens?: number; system?: string; }
export interface AgentResult { response: string; steps: number; tokens: number; reason: 'done' | 'limit-steps' | 'limit-tokens'; history: Msg[]; }

export async function runAgent(llm: LLM, tools: Toolbox, goal: string, op: Options = {}): Promise<AgentResult> {
  const maxSteps = op.maxSteps ?? 8, maxTokens = op.maxTokens ?? 50_000;
  const msgs: Msg[] = [
    { role: 'system', content: op.system ?? 'You are an agent. Use the tools when you need to. When you have the final answer, respond without calling tools.' },
    { role: 'user', content: goal }
  ];
  let tokens = 0;

  for (let step = 1; step <= maxSteps; step++) {
    const r = await llm.chat(msgs, tools.specs());              // reasoning
    tokens += r.tokens ?? 0;
    msgs.push({ role: 'assistant', content: r.content, toolCalls: r.toolCalls });
    if (r.toolCalls.length === 0) return { response: r.content, steps: step, tokens, reason: 'done', history: msgs };
    if (tokens > maxTokens) return { response: 'Token budget exhausted.', steps: step, tokens, reason: 'limit-tokens', history: msgs };

    for (const c of r.toolCalls) {                              // action + feedback
      const out = await tools.run(c);
      msgs.push({ role: 'tool', toolCallId: c.id, content: out.error ? `ERROR: ${out.text}` : out.text });
    }
  }
  return { response: 'Step limit reached without a final answer.', steps: maxSteps, tokens, reason: 'limit-steps', history: msgs };
}
