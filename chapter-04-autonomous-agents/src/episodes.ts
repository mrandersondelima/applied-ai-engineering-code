// src/episodes.ts
import type { LLM } from './llm.js';
import { LongMemory } from './memory.js';

export async function recordEpisode(llm: LLM, mem: LongMemory, user: string, task: string, history: string, success: boolean) {
  const r = await llm.chat([
    { role: 'system', content: 'You analyze an agent\'s run. Write ONE short, generic, actionable lesson for similar tasks (max. 200 characters). If there is no useful lesson, answer exactly NONE.' },
    { role: 'user', content: `Task: ${task}\nResult: ${success ? 'success' : 'failure'}\nSummarized history:\n${history.slice(0, 3000)}` }
  ]);
  const lesson = r.content.trim();
  if (lesson && lesson !== 'NONE') await mem.remember(user, `[lesson] Task: ${task} | ${success ? 'worked' : 'went wrong'} | ${lesson}`);
}
