function costEstimated(usage, price = { input: 0.15, output: 0.60 }) {  // US$ per million (example)
  return (usage.input * price.input + usage.output * price.output) / 1e6;
}
