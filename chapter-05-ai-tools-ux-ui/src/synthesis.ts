// src/synthesis.ts
import * as z from 'zod/v4';
import type { LLM } from './llm.js';   // interface from Chapter 4: chat(msgs) -> { content }

const Theme = z.object({
  title: z.string(),
  description: z.string(),
  quotes: z.array(z.object({ interview: z.string(), excerpt: z.string() })).min(1)
});
const Output = z.object({ themes: z.array(Theme).min(1).max(8) });

export async function synthesize(llm: LLM, interviews: Record<string, string>) {
  const corpus = Object.entries(interviews).map(([id, t]) => `### ${id}\n${t}`).join('\n\n');
  const r = await llm.chat([
    { role: 'system', content: 'You are a UX researcher. Group the interviews into up to 8 themes. Respond with JSON ONLY {"themes":[{"title","description","quotes":[{"interview","excerpt"}]}]}. The "excerpt" must be an EXACT copy of a short passage from the text.' },
    { role: 'user', content: corpus }
  ]);
  const raw = JSON.parse(r.content.match(/\{[\s\S]*\}/)?.[0] ?? '{}');
  const output = Output.parse(raw);

  // anti-hallucination check: every quote must exist in the indicated interview
  const invalid: string[] = [];
  for (const t of output.themes)
    for (const c of t.quotes)
      if (!interviews[c.interview]?.includes(c.excerpt)) invalid.push(`${t.title}: "${c.excerpt}"`);
  return { ...output, invalidQuotes: invalid };
}
