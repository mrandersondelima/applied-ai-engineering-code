// src/plan-nl.ts
import * as z from 'zod/v4';
import { askJSON } from './structured.js';
import { topologicalOrder, type Activity } from './schedule.js';
import type { LLM } from './llm.js';

const Plan = z.object({ activities: z.array(z.object({ id: z.string().regex(/^[A-Z0-9-]{1,8}$/), name: z.string().min(3), duration: z.number().positive().nullable(), depends: z.array(z.string()) })).min(2) });

export async function proposePlan(llm: LLM, description: string) {
  const r = await askJSON(llm, Plan, [
    { role: 'system', content: 'Turn the description into activities with a short id (A, B, ...), name, duration in workdays, and dependencies. If the description does not state the duration, use null (do NOT estimate). JSON {"activities":[{"id","name","duration","depends":[]}]}.' },
    { role: 'user', content: description }
  ]);
  const noDuration = r.activities.filter(a => a.duration === null).map(a => a.id);
  const complete: Activity[] = r.activities.map(a => ({ ...a, duration: a.duration ?? 0 }));
  topologicalOrder(complete);                                      // throws an error if there is a cycle or a nonexistent dependency
  return { activities: complete, questions: noDuration.map(id => `What is the estimated duration of ${id}?`) };
}
