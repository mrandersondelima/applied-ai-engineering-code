// src/fundamentals/training-cost.ts
export const trainingTokens = (tokensPerExample: number[], epochs: number) => tokensPerExample.reduce((s, t) => s + t, 0) * epochs;
export const trainingCostUSD = (tokens: number, usdPerMillion: number) => (tokens / 1_000_000) * usdPerMillion;
export const steps = (n: number, batch: number, epochs: number) => Math.ceil(n / batch) * epochs;
// trainingCostUSD(trainingTokens(Array(1000).fill(500), 3), 8) === 12
// steps(1000, 8, 3) === 375
