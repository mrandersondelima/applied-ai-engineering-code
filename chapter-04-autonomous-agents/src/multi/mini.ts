// src/multi/mini.ts
import type { LLM } from '../llm.js';
import type { Toolbox } from '../tools.js';
import { Agent } from './agent.js';

export async function miniSystem(llm: LLM, tools: Toolbox, request: string) {
  const analyst = new Agent('Analyst', 'turns vague requests into a clear goal and verifiable success criteria', llm);
  const planner = new Agent('Planner', 'creates a numbered list of 2 to 5 executable steps', llm);
  const executor = new Agent('Executor', 'executes ONE step using the tools and reports facts', llm, tools);
  const reviewer = new Agent('Reviewer', 'checks whether the result meets each criterion; answers APPROVED or lists failures', llm);

  const scope = await analyst.act(`User request: ${request}`);
  const plan = await planner.act(`Create the plan for:\n${scope}`);
  const steps = plan.split('\n').filter(l => /^\s*\d+[.)]/.test(l));
  const results: string[] = [];
  for (const s of steps) results.push(`${s} => ${await executor.act(s, results.join('\n'))}`);
  const verdict = await reviewer.act(`Criteria:\n${scope}\n\nResults:\n${results.join('\n')}`);
  return { scope, plan, results, verdict };
}
