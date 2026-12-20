// src/optimization/prompt-cache.ts
import { countTokens } from '../kit/llm.js';

const h = (s: string) => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(16); };

/** Orders from the most stable to the most volatile. Each block is a cache unit. */
export function buildPrompt(o: { system: string; tools: string; policies: string; examples: string; history: string; question: string }): string[] {
  return [o.system, o.tools, o.policies, o.examples, o.history, o.question];
}

export class PromptCacheSimulator {
  private seen = new Map<string, number>();                                  // prefix hash -> expires at
  constructor(private o: { ttlMs?: number; minTokens?: number; now?: () => number } = {}) {}
  process(blocks: string[]) {
    const t = (this.o.now ?? Date.now)(), ttl = this.o.ttlMs ?? 300_000, min = this.o.minTokens ?? 1024;
    let accumulated = '', tokens = 0, cached = 0; const prefixes: { hash: string; tokens: number }[] = [];
    for (const b of blocks) { accumulated += '\u0000' + b; tokens += countTokens(b); prefixes.push({ hash: h(accumulated), tokens }); }
    for (const p of prefixes) { const exp = this.seen.get(p.hash); if (exp !== undefined && exp > t && p.tokens >= min) cached = p.tokens; }
    for (const p of prefixes) this.seen.set(p.hash, t + ttl);                    // registers (or renews) all the prefixes
    return { totalTokens: tokens, cachedTokens: cached, newTokens: tokens - cached };
  }
}

export const inputCost = (newTokens: number, cachedTokens: number, pricePerMillion: number, readFactor = 0.1) =>
  (newTokens * pricePerMillion + cachedTokens * pricePerMillion * readFactor) / 1_000_000;
