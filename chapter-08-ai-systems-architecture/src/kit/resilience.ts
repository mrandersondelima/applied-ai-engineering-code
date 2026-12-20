// src/kit/resilience.ts
export async function withTimeout<T>(f: (signal: AbortSignal) => Promise<T>, ms: number): Promise<T> {
  const ac = new AbortController(); let timer: ReturnType<typeof setTimeout>;
  const limit = new Promise<never>((_, rej) => { timer = setTimeout(() => { ac.abort(); rej(new Error(`timeout after ${ms} ms`)); }, ms); });
  try { return await Promise.race([f(ac.signal), limit]); } finally { clearTimeout(timer!); }
}

export async function withRetry<T>(f: () => Promise<T>, o: { attempts?: number; baseMs?: number; shouldRetry?: (e: unknown) => boolean; sleep?: (ms: number) => Promise<void>; random?: () => number } = {}): Promise<T> {
  const { attempts = 3, baseMs = 200, shouldRetry = () => true, sleep = ms => new Promise(r => setTimeout(r, ms)), random = Math.random } = o;
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try { return await f(); } catch (e) {
      last = e; if (!shouldRetry(e) || i === attempts - 1) throw e;
      await sleep(baseMs * 2 ** i * (0.5 + random() / 2));          // exponential backoff with jitter
    }
  }
  throw last;
}

export class CircuitBreaker {
  private failures = 0; private openUntil = 0; private state: 'closed' | 'open' | 'half-open' = 'closed';
  constructor(private failureLimit = 5, private waitMs = 10_000, private now: () => number = Date.now) {}
  get status() { return this.state; }
  async call<T>(f: () => Promise<T>): Promise<T> {
    if (this.state === 'open') { if (this.now() < this.openUntil) throw new Error('circuit breaker open'); this.state = 'half-open'; }
    try { const r = await f(); this.failures = 0; this.state = 'closed'; return r; }
    catch (e) { this.failures++; if (this.state === 'half-open' || this.failures >= this.failureLimit) { this.state = 'open'; this.openUntil = this.now() + this.waitMs; } throw e; }
  }
}

/** Runs tasks with at most N in parallel, preserving the order of the results. */
export async function inBatches<T, R>(items: T[], concurrency: number, f: (x: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length); let next = 0;
  const worker = async () => { while (true) { const i = next++; if (i >= items.length) return; out[i] = await f(items[i], i); } };
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return out;
}
