// src/integrations/http.ts
export interface HttpOptions { attempts?: number; baseDelayMs?: number; timeoutMs?: number; fetchImpl?: typeof fetch; sleep?: (ms: number) => Promise<void> }

export class HttpError extends Error { constructor(public status: number, public body: string, msg: string) { super(msg); } }

export async function request(url: string, init: RequestInit, o: HttpOptions = {}): Promise<Response> {
  const { attempts = 4, baseDelayMs = 500, timeoutMs = 15_000, fetchImpl = fetch, sleep = (ms: number) => new Promise(r => setTimeout(r, ms)) } = o;
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const r = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
      if (r.status === 429 || r.status >= 500) {
        const ra = Number(r.headers.get('retry-after'));
        const delay = Number.isFinite(ra) && ra > 0 ? ra * 1000 : baseDelayMs * 2 ** i * (0.5 + Math.random() / 2);   // exponential backoff with jitter
        last = new HttpError(r.status, await r.text().catch(() => ''), `HTTP ${r.status}`);
        if (i < attempts - 1) { await sleep(delay); continue; }
        throw last;
      }
      if (!r.ok) throw new HttpError(r.status, await r.text().catch(() => ''), `HTTP ${r.status} at ${new URL(url).pathname}`);   // 4xx is not retried
      return r;
    } catch (e) {
      if (e instanceof HttpError && e.status < 500 && e.status !== 429) throw e;
      last = e;
      if (i < attempts - 1) await sleep(baseDelayMs * 2 ** i);
    }
  }
  throw last;
}
