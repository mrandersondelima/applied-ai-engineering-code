// src/retries.ts
export async function withRetries<T>(
  f: () => Promise<T>,
  { max = 4, baseMs = 100, isTransient = (_: unknown): boolean => true,
    sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms)) } = {}
): Promise<T> {
  let last: unknown;
  for (let t = 0; t < max; t++) {
    try {
      return await f();
    } catch (e) {
      last = e;
      if (!isTransient(e) || t === max - 1) break; // does not wait after the last attempt
      await sleep(baseMs * 2 ** t);
    }
  }
  throw last;
}
