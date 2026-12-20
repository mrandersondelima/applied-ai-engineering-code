// src/platform/hybrid-router.ts
import type { LLM } from '../kit/llm.js';
import type { Classification } from './policies.js';

export interface Destination { name: string; llm: LLM; accepts: Classification[]; relativeCost: number }

/** Chooses the CHEAPEST destination that accepts the data classification. With no possible destination, it fails closed (nothing leaves). */
export function chooseDestination(destinations: Destination[], classification: Classification): Destination {
  const ok = destinations.filter(d => d.accepts.includes(classification)).sort((a, b) => a.relativeCost - b.relativeCost);
  if (!ok.length) throw new Error(`No destination accepts data of class "${classification}"`);
  return ok[0];
}

export function hybridLlm(destinations: Destination[], classify: (text: string) => Classification): LLM {
  return { name: 'hybrid', async chat(msgs, op) {
    const text = msgs.map(m => m.content).join('\n');
    const cls = classify(text);                       // the classification comes from CODE and rules (for example, SSN detection), not from the model
    return chooseDestination(destinations, cls).llm.chat(msgs, op);
  } };
}
