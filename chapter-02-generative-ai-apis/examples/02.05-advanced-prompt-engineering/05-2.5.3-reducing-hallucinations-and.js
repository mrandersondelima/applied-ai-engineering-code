async function vote(prompt, n = 5) {
  const responses = await Promise.all(Array.from({ length: n }, () =>
    generate('openai', { model: M, prompt, system: 'Answer only with the final value.', temperature: 0.8 })));
  const count = new Map();
  for (const { text } of responses) count.set(text.trim(), (count.get(text.trim()) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1])[0];   // [answer, votes]
}
