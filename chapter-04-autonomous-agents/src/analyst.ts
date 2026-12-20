// src/analyst.ts
import { Annotation, StateGraph, START, END, MemorySaver } from '@langchain/langgraph';
import * as z from 'zod/v4';
import type { LLM } from './llm.js';
import { Toolbox } from './tools.js';
import { LongMemory } from './memory.js';
import { Observer } from './observer.js';
import { Guard } from './guardrails.js';
import { safeAgent } from './safeAgent.js';
import { recordEpisode } from './episodes.js';

const AnalystState = Annotation.Root({
  user: Annotation<string>,
  goal: Annotation<string>,
  lessons: Annotation<string[]>({ reducer: (_a, n) => n, default: () => [] }),
  steps: Annotation<string[]>({ reducer: (_a, n) => n, default: () => [] }),
  results: Annotation<string[]>({ reducer: (a, n) => a.concat(n), default: () => [] }),
  failures: Annotation<number>({ reducer: (_a, n) => n, default: () => 0 }),
  report: Annotation<string>({ reducer: (_a, n) => n, default: () => '' }),
  approved: Annotation<boolean>({ reducer: (_a, n) => n, default: () => false })
});
type S = typeof AnalystState.State;

export function buildAnalyst(llm: LLM, tools: Toolbox, mem: LongMemory, obs: Observer) {
  const guard = () => new Guard({
    toolsAllowed: new Set(['exchange-rate', 'product-data', 'calculate-growth']),
    needsApproval: new Set(), maxIdentical: 2, maxCallsPerTool: 10
  });

  const recall = async (s: S) => ({ lessons: (await mem.search(s.user, s.goal, 3)).map(f => f.text) });

  const plan = async (s: S) => {
    const r = await llm.chat([
      { role: 'system', content: 'You plan analyses. Respond with JSON ONLY {"steps":[...]} with 2 to 5 short steps that use the available tools. Steps already done are not repeated.' },
      { role: 'user', content: `Goal: ${s.goal}\nPrevious lessons:\n${s.lessons.join('\n') || '(none)'}\nAlready done:\n${s.results.join('\n') || '(nothing)'}` }
    ]);
    const json = r.content.match(/\{[\s\S]*\}/)?.[0] ?? '{}';
    const p = z.object({ steps: z.array(z.string()).min(1).max(6) }).safeParse(JSON.parse(json));
    return { steps: p.success ? p.data.steps : [s.goal] };      // fallback plan: the goal itself
  };

  const execute = async (s: S) => {
    const step = s.steps[0];
    const r = await safeAgent(llm, tools, guard(), async () => false, obs,
      `Overall goal: ${s.goal}\nExecute ONLY this step and answer with the facts obtained: ${step}\nContext:\n${s.results.join('\n') || '(nothing)'}`,
      { maxSteps: 6, maxTokens: 30_000, maxMs: 60_000 });
    if (r.reason !== 'done') return { failures: s.failures + 1 };
    return { steps: s.steps.slice(1), results: [`${step} => ${r.response}`], failures: 0 };
  };

  const synthesize = async (s: S) => {
    const r = await llm.chat([
      { role: 'system', content: 'Write a short report using ONLY the facts provided. Every number must come from the facts. If data is missing, say it is missing.' },
      { role: 'user', content: `Goal: ${s.goal}\nFacts:\n${s.results.join('\n')}` }
    ]);
    return { report: r.content };
  };

  const review = async (s: S) => {
    const r = await llm.chat([
      { role: 'system', content: 'Check that ALL the numbers in the report appear in the facts. Answer APPROVED or list the numbers without a source.' },
      { role: 'user', content: `Facts:\n${s.results.join('\n')}\n\nReport:\n${s.report}` }
    ]);
    return { approved: r.content.trim().startsWith('APPROVED') };
  };

  const learn = async (s: S) => {
    await recordEpisode(llm, mem, s.user, s.goal, s.results.join('\n'), s.approved);
    return {};
  };

  return new StateGraph(AnalystState)
    .addNode('recall', recall)
    .addNode('plan', plan)
    .addNode('execute', execute)
    .addNode('synthesize', synthesize)
    .addNode('review', review)
    .addNode('learn', learn)
    .addEdge(START, 'recall')
    .addEdge('recall', 'plan')
    .addConditionalEdges('plan', () => 'execute', ['execute'])
    .addConditionalEdges('execute', s =>
      s.failures >= 2 ? 'synthesize'               // gives up on the step, reports what it has
      : s.failures > 0 ? 'plan'                    // replans
      : s.steps.length ? 'execute' : 'synthesize', ['execute', 'plan', 'synthesize'])
    .addEdge('synthesize', 'review')
    .addConditionalEdges('review', s => (s.approved ? 'learn' : 'learn'), ['learn'])
    .addEdge('learn', END)
    .compile({ checkpointer: new MemorySaver() });
}
