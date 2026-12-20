const wait = ms => new Promise(r => setTimeout(r, ms));

function isTransientError(e) {
  const s = e.status ?? e.response?.status;
  return s === 429 || (s >= 500 && s < 600) || ['ETIMEDOUT', 'ECONNRESET', 'ECONNABORTED'].includes(e.code)
      || e.name === 'AbortError';
}

export async function withRetry(fn, { attempts = 4, base = 500, max = 15000 } = {}) {
  let last;
  for (let i = 0; i < attempts; i++) {
    try { return await fn(i); }
    catch (e) {
      last = e;
      if (!isTransientError(e) || i === attempts - 1) throw e;
      const delay = Math.min(max, base * 2 ** i) * (0.5 + Math.random() / 2);   // jitter avoids a thundering herd
      await wait(delay);
    }
  }
  throw last;
}

// with a timeout per attempt
const r = await withRetry(i => openai.chat.completions.create(
  { model: M, messages },
  { signal: AbortSignal.timeout(30_000) }));
