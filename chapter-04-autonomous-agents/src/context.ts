// src/context.ts
import type { Msg, LLM } from './llm.js';

/** Cuts long tool results, keeping the beginning and the end. */
export function truncateResults(msgs: Msg[], max = 1500): Msg[] {
  return msgs.map(m => m.role === 'tool' && m.content.length > max
    ? { ...m, content: m.content.slice(0, max * 0.7) + `\n[... ${m.content.length - max} characters omitted ...]\n` + m.content.slice(-max * 0.3) }
    : m);
}

/** Keeps the most recent messages without separating assistant(toolCalls) from its tool results. */
export function safeWindow(msgs: Msg[], maxMsgs: number): Msg[] {
  const system = msgs.filter(m => m.role === 'system');
  let rest = msgs.filter(m => m.role !== 'system');
  if (rest.length <= maxMsgs) return msgs;
  let cut = rest.length - maxMsgs;
  while (cut < rest.length && rest[cut].role === 'tool') cut++;   // do not start with an orphan tool
  rest = rest.slice(cut);
  return [...system, ...rest];
}
