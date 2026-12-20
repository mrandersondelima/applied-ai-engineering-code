// src/kit/scripted.ts
import type { LLM, Msg, Reply } from './llm.js';
import { countTokens, cost } from './llm.js';

export function scriptedLlm(responses: string[], name = 'scripted'): LLM & { calls: Msg[][] } {
  const calls: Msg[][] = []; let i = 0;
  return {
    name, calls,
    async chat(msgs): Promise<Reply> {
      calls.push(msgs.map(m => ({ ...m })));
      if (i >= responses.length) throw new Error('Script exhausted');
      const content = responses[i++];
      const tIn = msgs.reduce((s, m) => s + countTokens(m.content), 0), tOut = countTokens(content);
      return { content, tokensIn: tIn, tokensOut: tOut, model: name, costUSD: cost(tIn, tOut, { inputPerMillion: 3, outputPerMillion: 15 }), latencyMs: 0 };
    }
  };
}

// Usage: the agent looks up Ana's order O-1001 and answers.
// const llm = scriptedLlm([
//   '{"thought":"I need the status","action":{"tool":"lookup_order","args":{"number":"O-1001"}}}',
//   '{"thought":"I have the data","final":"Your order O-1001 is in transit, expected on 12/22."}'
// ]);
// const r = await react('Where is order O-1001?', { llm, toolbox: storeToolbox(), ctx: { user: 'ana', permissions: new Set() } });
