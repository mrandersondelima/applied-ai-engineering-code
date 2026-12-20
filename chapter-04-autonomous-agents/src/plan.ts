// src/plan.ts
import * as z from 'zod/v4';
import type { LLM } from './llm.js';
import { Toolbox } from './tools.js';
import { runAgent } from './agent.js';

const Plan = z.object({ steps: z.array(z.string()).min(1).max(8) });

async function generatePlan(llm: LLM, goal: string, done: string[] = []): Promise<string[]> {
  const r = await llm.chat([
    { role: 'system', content: 'You are a planner. Respond with JSON ONLY: {"steps":["..."]} with 1 to 8 short steps, in execution order. If a step has already been done, do not repeat it.' },
    { role: 'user', content: `Goal: ${goal}\nSteps already completed:\n${done.map((f, i) => `${i + 1}. ${f}`).join('\n') || '(none)'}` }
  ]);
  const json = r.content.match(/\{[\s\S]*\}/)?.[0] ?? '{}';
  return Plan.parse(JSON.parse(json)).steps;
}

export async function planAndExecute(llm: LLM, tools: Toolbox, goal: string) {
  let plan = await generatePlan(llm, goal);
  const done: string[] = [];
  const results: string[] = [];
  let replans = 0;

  while (plan.length) {
    const step = plan.shift()!;
    const r = await runAgent(llm, tools, `Overall task: ${goal}\nExecute ONLY this step: ${step}\nContext so far:\n${results.join('\n') || '(nothing)'}`, { maxSteps: 5 });
    if (r.reason !== 'done') {
      if (++replans > 2) return { ok: false as const, done, results };
      plan = await generatePlan(llm, goal, done);      // replan from what has already been done
      continue;
    }
    done.push(step);
    results.push(`${step} => ${r.response}`);
  }
  return { ok: true as const, done, results };
}
