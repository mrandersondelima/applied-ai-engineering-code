async function generateWithFallback(args, order = [['openai', 'gpt-6-luna'], ['anthropic', 'claude-haiku-4-5']]) {
  let error;
  for (const [provider, model] of order) {
    try { return { ...(await withRetry(() => generate(provider, { ...args, model }))), provider, model }; }
    catch (e) { error = e; console.warn(`${provider}/${model} failed:`, e.message); }
  }
  throw error;
}
