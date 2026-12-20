// src/multi/group.ts
import type { LLM, Msg } from '../kit/llm.js';

export interface Participant { name: string; role: string; llm: LLM }
export async function groupChat(o: { topic: string; participants: Participant[]; maxMessages?: number; finished?: (history: { from: string; text: string }[]) => boolean; budgetUSD?: number }) {
  const max = o.maxMessages ?? 8, history: { from: string; text: string }[] = []; let cost = 0, i = 0;
  while (history.length < max && cost < (o.budgetUSD ?? 0.1)) {
    const p = o.participants[i++ % o.participants.length];                                             // round-robin: a simple, predictable rule
    const msgs: Msg[] = [
      { role: 'system', content: `You are ${p.name}, ${p.role}. Take part in a discussion about: ${o.topic}. Be brief (max. 3 sentences). Disagree when there is a reason; do not repeat what has already been said. When the group reaches a conclusion, write CONCLUSION: followed by it.` },
      { role: 'user', content: history.length ? history.map(h => `${h.from}: ${h.text}`).join('\n') : 'Start the discussion.' }
    ];
    const r = await p.llm.chat(msgs); cost += r.costUSD; history.push({ from: p.name, text: r.content });
    if (o.finished?.(history) || /CONCLUSION:/.test(r.content)) return { history, stopReason: 'conclusion' as const, costUSD: cost };
  }
  return { history, stopReason: history.length >= max ? 'max-messages' as const : 'budget' as const, costUSD: cost };
}
