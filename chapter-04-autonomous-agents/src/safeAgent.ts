// src/safeAgent.ts
import type { LLM, Msg } from './llm.js';
import { Toolbox } from './tools.js';
import { Guard, checkOutput, type Approver } from './guardrails.js';
import { Observer, mask } from './observer.js';

export async function safeAgent(llm: LLM, tools: Toolbox, guard: Guard, approve: Approver, obs: Observer,
  goal: string, op = { maxSteps: 8, maxTokens: 50_000, maxMs: 120_000 }) {
  const t0 = Date.now(); let tokens = 0;
  const msgs: Msg[] = [
    { role: 'system', content: 'You are an agent. Use tools when you need to. Respond with a final answer, without tools, when you are done.' },
    { role: 'user', content: goal }
  ];
  obs.record({ type: 'start', goal: mask(goal) });
  const end = (reason: string, steps: number, response: string) => {
    obs.record({ type: 'end', reason, steps, tokens, ms: Date.now() - t0 });
    return { reason, steps, tokens, response };
  };

  for (let step = 1; step <= op.maxSteps; step++) {
    if (Date.now() - t0 > op.maxMs) return end('limit-time', step - 1, 'Time exhausted.');
    const start = Date.now();
    const r = await llm.chat(msgs, tools.specs());
    tokens += r.tokens ?? 0;
    obs.record({ type: 'llm', step, ms: Date.now() - start, tokens: r.tokens ?? 0, tools: r.toolCalls.map(c => c.name) });
    msgs.push({ role: 'assistant', content: r.content, toolCalls: r.toolCalls });

    if (r.toolCalls.length === 0) {
      const problem = checkOutput(r.content);
      if (problem) { obs.record({ type: 'guardrail', rule: 'output', detail: problem }); return end('blocked-output', step, 'I cannot deliver this response.'); }
      return end('done', step, r.content);
    }
    if (tokens > op.maxTokens) return end('limit-tokens', step, 'Token budget exhausted.');

    for (const c of r.toolCalls) {
      let verdict = guard.evaluate(c);
      if (verdict.ok === 'approve') {
        const yes = await approve(c, `Sensitive action: ${c.name}`);
        obs.record({ type: 'approval', name: c.name, decision: yes ? 'approved' : 'denied' });
        verdict = yes ? { ok: true } : { ok: false, reason: 'The action was denied by the user. Propose an alternative.' };
      }
      if (verdict.ok !== true) {
        const reason = (verdict as any).reason as string;
        obs.record({ type: 'guardrail', rule: 'tool', detail: reason });
        msgs.push({ role: 'tool', toolCallId: c.id, content: `BLOCKED: ${reason}` });
        continue;
      }
      const ti = Date.now();
      const o = await tools.run(c);
      obs.record({ type: 'tool', step, name: c.name, ms: Date.now() - ti, error: o.error });
      msgs.push({ role: 'tool', toolCallId: c.id, content: o.error ? `ERROR: ${o.text}` : o.text });
    }
  }
  return end('limit-steps', op.maxSteps, 'Step limit reached.');
}
