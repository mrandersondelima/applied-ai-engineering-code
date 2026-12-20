// src/project/synthetic.ts
import type { ChatModel } from '../lora/local-client.js';
import type { Extraction } from '../evaluation/metrics.js';

export interface LabeledExample { text: string; label: Extraction }
export interface SyntheticExample extends LabeledExample { origin: 'synthetic'; reviewed: boolean }

/** Asks for variations of a real example. Returns [] if the answer is not a JSON array of texts. Everything comes out as not reviewed. */
export async function generateVariations(generator: ChatModel, example: LabeledExample, n: number): Promise<SyntheticExample[]> {
  const r = await generator.chat([
    { role: 'system', content: 'You write realistic variations of customer messages for an online store in the United States. Answer only with a JSON array of texts.' },
    { role: 'user', content: `Write ${n} variations of the message below, keeping exactly the same meaning (same type, same order, same urgency). Change the vocabulary, length, and register (formal, informal, with typos).\n\nMessage: ${example.text}` }
  ]);
  let arr: unknown;
  try { arr = JSON.parse(r.content.trim()); } catch { return []; }
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    .slice(0, n)
    .map(text => ({ text: text.trim(), label: example.label, origin: 'synthetic' as const, reviewed: false }));
}
