// Teaching mini-BPE: one merge step
function mostFrequentPair(tokens) {
  const counts = new Map();
  for (let i = 0; i < tokens.length - 1; i++) {
    const pair = tokens[i] + '|' + tokens[i + 1];
    counts.set(pair, (counts.get(pair) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
}
mostFrequentPair([...'banana banana']);  // ['a|n', 4]
