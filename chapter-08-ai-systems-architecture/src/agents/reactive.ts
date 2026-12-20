// src/agents/reactive.ts
import * as z from 'zod/v4';
import type { LLM } from '../kit/llm.js';
import { withRetry, withTimeout } from '../kit/resilience.js';

/** Generic reactive pattern: validated input -> prompt -> model -> validated output. */
export function createReactive<I, O>(cfg: { llm: LLM; system: string; inputSchema: z.ZodType<I>; outputSchema: z.ZodType<O>; build: (i: I) => string; timeoutMs?: number }) {
  return async function execute(rawInput: unknown): Promise<{ output: O; costUSD: number; latencyMs: number }> {
    const input = cfg.inputSchema.parse(rawInput);                                   // boundary: do not trust the input
    const r = await withRetry(() => withTimeout(signal => cfg.llm.chat([{ role: 'system', content: cfg.system }, { role: 'user', content: cfg.build(input) }], { signal, temperature: 0 }), cfg.timeoutMs ?? 15_000), { attempts: 2 });
    let json: unknown; try { json = JSON.parse(r.content); } catch { throw new Error('Model output is not valid JSON'); }
    return { output: cfg.outputSchema.parse(json), costUSD: r.costUSD, latencyMs: r.latencyMs };   // boundary: do not trust the output
  };
}
