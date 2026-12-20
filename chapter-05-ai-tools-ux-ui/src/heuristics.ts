// src/heuristics.ts
import * as z from 'zod/v4';
import type { LLM } from './llm.js';
const Problem = z.object({
  heuristic: z.string(), element: z.string(), problem: z.string(),
  severity: z.number().int().min(0).max(4), suggestion: z.string()
});
export const Report = z.object({ problems: z.array(Problem) });

export async function evaluateScreen(llm: LLM, html: string) {
  const r = await llm.chat([
    { role: 'system', content: 'You are a usability expert. Evaluate the HTML against Nielsen\'s 10 heuristics. Respond with JSON ONLY {"problems":[{heuristic,element,problem,severity(0-4),suggestion}]}. Cite the exact element (selector or snippet). Do not invent elements that are not in the HTML.' },
    { role: 'user', content: html }
  ]);
  const report = Report.parse(JSON.parse(r.content.match(/\{[\s\S]*\}/)?.[0] ?? '{}'));
  return report.problems.sort((a, b) => b.severity - a.severity);
}
