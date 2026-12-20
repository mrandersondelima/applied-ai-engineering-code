// src/moscow.ts
import * as z from 'zod/v4';
import { askJSON } from './structured.js';
import type { LLM } from './llm.js';

const Classification = z.object({ classification: z.array(z.object({ id: z.string(), group: z.enum(['must', 'should', 'could', 'wont']), justification: z.string().min(10) })) });

export async function proposeMoSCoW(llm: LLM, goal: string, items: { id: string; title: string; effort: number }[], capacity: number) {
  const r = await askJSON(llm, Classification, [
    { role: 'system', content: `Classify each item as must/should/could/wont for the given goal. Must = the delivery makes no sense without the item. Use ONLY the data provided and justify by citing the goal. Do not invent facts. JSON {"classification":[{"id","group","justification"}]}.` },
    { role: 'user', content: `Goal: ${goal}\nItems:\n${items.map(i => `${i.id}: ${i.title} (effort ${i.effort})`).join('\n')}` }
  ]);
  const known = new Set(items.map(i => i.id));
  const valid = r.classification.filter(c => known.has(c.id));                          // discards invented ids
  const missing = items.filter(i => !valid.some(c => c.id === i.id)).map(i => i.id);
  const effortMust = items.filter(i => valid.find(c => c.id === i.id)?.group === 'must').reduce((s, i) => s + i.effort, 0);
  const warnings: string[] = [];
  if (missing.length) warnings.push(`Items without a classification: ${missing.join(', ')}`);
  if (effortMust > 0.6 * capacity) warnings.push(`Must adds up to ${effortMust} points, above 60% of the capacity (${capacity}). Review the scope or the capacity.`);
  return { classification: valid, warnings };
}
