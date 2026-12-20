// Per-call cost log: always use something like this in production
const PRICES = {                                // US$ per 1 million tokens (example; check the current ones)
  'gpt-6-luna': { input: 0.15, output: 0.60 },   // illustrative values: replace with the model's current prices
};

export function computeCost(model, usage) {
  const p = PRICES[model]; if (!p) return null;
  return (usage.input * p.input + usage.output * p.output) / 1e6;
}
