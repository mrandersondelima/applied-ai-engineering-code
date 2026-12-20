// src/evaluation/robustness.ts
import { mulberry32 } from './statistics.js';

export type Perturbation = (text: string) => string;

const lowercase: Perturbation = t => t.toLowerCase();
const uppercase: Perturbation = t => t.toUpperCase();
const greeting: Perturbation = t => `Hi, how are you? ${t}`;
const noPunctuation: Perturbation = t => t.replace(/[.,;:!?]/g, '');
/** Swaps two neighboring letters in a word of 4 or more letters (deterministic by seed). */
export const withTypo = (seed = 1): Perturbation => t => {
  const rng = mulberry32(seed);
  const words = t.split(' ');
  const candidates = words.map((w, i) => (w.length >= 4 ? i : -1)).filter(i => i >= 0);
  if (candidates.length === 0) return t;
  const i = candidates[Math.floor(rng() * candidates.length)], w = words[i], j = 1 + Math.floor(rng() * (w.length - 2));
  words[i] = w.slice(0, j) + w[j + 1] + w[j] + w.slice(j + 2);
  return words.join(' ');
};

export const PERTURBATIONS: Record<string, Perturbation> = { lowercase, uppercase, greeting, noPunctuation, typo: withTypo(7) };

/** Drop in accuracy (in points) per perturbation, relative to the original text. */
export async function dropPerPerturbation(texts: string[], passed: (text: string, index: number) => Promise<boolean>, perturbations = PERTURBATIONS) {
  const original = await Promise.all(texts.map((t, i) => passed(t, i)));
  const rate0 = original.filter(Boolean).length / texts.length;
  const output: Record<string, number> = {};
  for (const [name, f] of Object.entries(perturbations)) {
    const r = await Promise.all(texts.map((t, i) => passed(f(t), i)));
    output[name] = rate0 - r.filter(Boolean).length / texts.length;
  }
  return { originalRate: rate0, drops: output };
}
