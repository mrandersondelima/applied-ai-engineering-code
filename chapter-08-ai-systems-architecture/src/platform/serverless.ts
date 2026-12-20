// src/platform/serverless.ts — the typical shape of a function handler and the good practices
import type { LLM } from '../kit/llm.js';

// 1. Expensive initialization OUTSIDE the handler: it is reused while the instance is "warm".
let globalLlm: LLM | undefined;
const getLlm = (create: () => LLM) => (globalLlm ??= create());

export interface QueueEvent { records: { id: string; body: string }[] }
export interface BatchResult { failures: { itemId: string }[] }

/** A queue handler: processes a batch and reports WHICH items failed, so that only those are redelivered. */
export function createHandler(create: () => LLM, handle: (llm: LLM, text: string) => Promise<void>, remainingMs: () => number) {
  return async (ev: QueueEvent): Promise<BatchResult> => {
    const llm = getLlm(create), failures: { itemId: string }[] = [];
    for (const rec of ev.records) {
      if (remainingMs() < 5000) { failures.push({ itemId: rec.id }); continue; }      // 2. does not start what there is no time to finish; returns it to the queue
      try { await handle(llm, rec.body); }                                          // 3. the handling must be IDEMPOTENT (the queue may deliver again)
      catch { failures.push({ itemId: rec.id }); }
    }
    return { failures };                                                               // 4. partial failure: redelivers only the items that failed
  };
}
