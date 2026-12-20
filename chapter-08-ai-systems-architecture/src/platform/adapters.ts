// src/platform/adapters.ts
import { cost, type LLM, type Prices } from '../kit/llm.js';

/** Provider X's (fictional) format. Nothing outside this file should know it. */
interface ProviderXResponse { choices: { text: string }[]; usage: { in: number; out: number } }
interface ProviderXClient { generate(req: { prompt: string; temp: number }): Promise<ProviderXResponse> }

export function adaptProviderX(client: ProviderXClient, model: string, prices: Prices): LLM {
  return { name: `x:${model}`, async chat(msgs, op) {
    const start = Date.now();
    const r = await client.generate({ prompt: msgs.map(m => `${m.role}: ${m.content}`).join('\n'), temp: op?.temperature ?? 0 });
    return { content: r.choices[0]?.text ?? '', tokensIn: r.usage.in, tokensOut: r.usage.out, model, costUSD: cost(r.usage.in, r.usage.out, prices), latencyMs: Date.now() - start };
  } };
}

export type LlmFactory = (cfg: Record<string, unknown>) => LLM;

/** Builds the model from a configuration (for example, read from a file or from the configuration registry). */
export function createFromConfig(cfg: { type: string; [k: string]: unknown }, factories: Record<string, LlmFactory>): LLM {
  const f = factories[cfg.type];
  if (!f) throw new Error(`Unknown provider type: ${cfg.type}`);
  return f(cfg);
}
