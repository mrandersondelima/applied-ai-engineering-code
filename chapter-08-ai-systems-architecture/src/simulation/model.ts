// src/simulation/model.ts
import { mulberry32 } from './prng.js';

export type Complexity = 'simple' | 'medium' | 'hard';
export type Level = 'small' | 'medium' | 'large';
export const LEVELS: Level[] = ['small', 'medium', 'large'];

export interface LevelConfig { inputUSDperM: number; outputUSDperM: number; latencyMs: number; pSuccess: Record<Complexity, number> }

/** FICTITIOUS, round values, for checking by hand. Replace them with your own, measured ones. */
export const CATALOG: Record<Level, LevelConfig> = {
  small: { inputUSDperM: 0.25, outputUSDperM: 1.25, latencyMs: 600, pSuccess: { simple: 0.95, medium: 0.70, hard: 0.30 } },
  medium: { inputUSDperM: 3, outputUSDperM: 15, latencyMs: 1800, pSuccess: { simple: 0.98, medium: 0.92, hard: 0.65 } },
  large: { inputUSDperM: 15, outputUSDperM: 75, latencyMs: 4500, pSuccess: { simple: 0.99, medium: 0.97, hard: 0.90 } }
};

export interface Scenario { requests: number; mix: Record<Complexity, number>; avgInputTokens: number; avgOutputTokens: number }
export const SCENARIO_STORE: Scenario = { requests: 100_000, mix: { simple: 0.6, medium: 0.3, hard: 0.1 }, avgInputTokens: 1500, avgOutputTokens: 400 };

export interface Request { complexity: Complexity; inputTokens: number; outputTokens: number; u: number }

export function generateLoad(c: Scenario, rng: () => number): Request[] {
  if (Math.abs(c.mix.simple + c.mix.medium + c.mix.hard - 1) > 1e-9) throw new Error('The mix must add up to 1');
  const load: Request[] = [];
  for (let i = 0; i < c.requests; i++) {
    const x = rng();
    const complexity: Complexity = x < c.mix.simple ? 'simple' : x < c.mix.simple + c.mix.medium ? 'medium' : 'hard';
    // Uniform multiplier in [0.5, 1.5): mean 1, that is, it varies without changing the requested average.
    load.push({ complexity, inputTokens: Math.round(c.avgInputTokens * (0.5 + rng())), outputTokens: Math.round(c.avgOutputTokens * (0.5 + rng())), u: rng() });
  }
  return load;
}

export const callCost = (n: Level, tIn: number, tOut: number) => (tIn * CATALOG[n].inputUSDperM + tOut * CATALOG[n].outputUSDperM) / 1_000_000;

export { mulberry32 };
