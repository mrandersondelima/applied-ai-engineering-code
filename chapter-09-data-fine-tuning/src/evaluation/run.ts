// src/evaluation/run.ts
import type { ChatModel } from '../lora/local-client.js';
import { evaluateExtraction, type Extraction, type ItemResult } from './metrics.js';

export interface TestItem { id: string; text: string; expected: Extraction; slice?: string }
export interface ItemOutput extends ItemResult { id: string; slice?: string; ms: number; tokensIn: number; tokensOut: number; callError?: string }

export async function runTest(model: ChatModel, system: string, items: TestItem[], concurrency = 4): Promise<ItemOutput[]> {
  const outputs: ItemOutput[] = new Array(items.length);
  let next = 0;
  async function worker() {
    for (;;) {
      const i = next++;
      if (i >= items.length) return;
      const it = items[i], t0 = Date.now();
      try {
        const r = await model.chat([{ role: 'system', content: system }, { role: 'user', content: it.text }]);
        outputs[i] = { id: it.id, slice: it.slice, ...evaluateExtraction(it.expected, r.content), ms: Date.now() - t0, tokensIn: r.tokensIn, tokensOut: r.tokensOut };
      } catch (e) {
        // A failed call counts as an invalid output: the real system would fail too
        outputs[i] = { id: it.id, slice: it.slice, ...evaluateExtraction(it.expected, ''), ms: Date.now() - t0, tokensIn: 0, tokensOut: 0, callError: (e as Error).message };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return outputs;
}

export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const v = [...values].sort((a, b) => a - b);
  return v[Math.min(v.length - 1, Math.max(0, Math.ceil((p / 100) * v.length) - 1))];
}

export function reportBySlice(outputs: ItemOutput[]) {
  const groups = new Map<string, ItemOutput[]>();
  for (const s of outputs) { const k = s.slice ?? 'general'; (groups.get(k) ?? groups.set(k, []).get(k)!).push(s); }
  return [...groups].map(([slice, v]) => ({ slice, n: v.length, exact: v.filter(x => x.exact).length / v.length, validJson: v.filter(x => x.valid).length / v.length }));
}
