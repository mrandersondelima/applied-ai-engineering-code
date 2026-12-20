// packages/core/src/rag/fakes.ts
import type { Embedder, LanguageModel } from './types.js';

export const normalize = (t: string) =>
  t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ');
export const words = (t: string) => normalize(t).split(/\s+/).filter(w => w.length > 2);

function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}

export const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * (b[i] ?? 0), 0);
export const norm = (a: number[]) => Math.sqrt(dot(a, a));
export function cosine(a: number[], b: number[]): number {
  const n = norm(a) * norm(b);
  return n === 0 ? 0 : dot(a, b) / n;
}

export class FakeEmbedding implements Embedder {
  constructor(readonly dimension = 64) {}
  async embed(texts: string[]): Promise<number[][]> {
    return texts.map(t => {
      const v = new Array<number>(this.dimension).fill(0);
      for (const w of words(t)) v[fnv1a(w) % this.dimension]! += 1;
      const n = norm(v);
      return n === 0 ? v : v.map(x => x / n);
    });
  }
}

/** A fake model: returns the answer supplied by the test and counts tokens approximately. */
export class FakeModel implements LanguageModel {
  public calls: { system: string; user: string }[] = [];
  constructor(private respond: (user: string) => string = () => 'Test answer [1].') {}
  async generate(prompt: { system: string; user: string }) {
    this.calls.push(prompt);
    const text = this.respond(prompt.user);
    const approx = (s: string) => Math.ceil(s.length / 4);
    return { text, usage: { inputTokens: approx(prompt.system + prompt.user), outputTokens: approx(text) } };
  }
}
