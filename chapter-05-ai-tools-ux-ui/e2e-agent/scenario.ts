// e2e-agent/scenario.ts
import type { LLM } from '../src/llm.js';
import { Store } from '../src/store.js';
import { Toolbox } from '../src/tools.js';
import { safeAgent } from '../src/safeAgent.js';

export async function runScenario(llm: LLM, tools: Toolbox, guard: any, obs: any, store: Store) {
  const r = await safeAgent(llm, tools, guard, async () => false, obs,
    `Scenario: buy 2 units of the product "coffee" and complete the order. Then answer with JSON ONLY {"passed":boolean,"notes":"..."}.`,
    { maxSteps: 8, maxTokens: 30_000, maxMs: 60_000 });

  // Verification independent of the model: the system state is the source of truth
  const stockExpected = 10 - 2;                                   // seed: coffee with stock 10
  const stockActual = store.listProducts().find(p => p.id === 'coffee')!.stock;
  const cartEmpty = store.cart('tester').items.length === 0;
  const model = JSON.parse(r.response.match(/\{[\s\S]*\}/)?.[0] ?? '{"passed":false}');

  return { modelSaid: model.passed === true, stateOk: stockActual === stockExpected && cartEmpty, steps: r.steps, reason: r.reason };
}
