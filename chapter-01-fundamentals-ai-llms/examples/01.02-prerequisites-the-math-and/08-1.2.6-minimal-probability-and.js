function softmax(xs) {
  const max = Math.max(...xs);                 // numerical stability
  const exps = xs.map(x => Math.exp(x - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map(e => e / sum);
}
softmax([2, 1, 0.1]); // ≈ [0.659, 0.242, 0.099], sum 1
