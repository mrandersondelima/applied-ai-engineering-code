// src/optimization/streaming.ts
import http from 'node:http';
import type { Msg } from '../kit/llm.js';

export interface LLMStream { name: string; chatStream(msgs: Msg[], o?: { signal?: AbortSignal }): AsyncIterable<string> }

const defaultSleep = (ms: number, signal?: AbortSignal) => new Promise<void>((res, rej) => {
  const t = setTimeout(res, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); rej(new Error('cancelled')); }, { once: true });
});

/** Test model: emits the text in pieces, with configurable delays and an optional failure midway. */
export function fakeStream(text: string, o: { firstDelayMs?: number; perChunkDelayMs?: number; chunkSize?: number; failAfter?: number; sleep?: (ms: number, signal?: AbortSignal) => Promise<void> } = {}): LLMStream {
  const sleep = o.sleep ?? defaultSleep;
  return { name: 'fake-stream', async *chatStream(_msgs, op = {}) {
    await sleep(o.firstDelayMs ?? 300, op.signal);
    const size = o.chunkSize ?? 12; let n = 0;
    for (let i = 0; i < text.length; i += size) {
      if (op.signal?.aborted) throw new Error('cancelled');
      if (o.failAfter !== undefined && n >= o.failAfter) throw new Error('connection interrupted');
      yield text.slice(i, i + size); n++;
      await sleep(o.perChunkDelayMs ?? 20, op.signal);
    }
  } };
}

/** Measures TTFT and total time of any stream. */
export async function measureStream(stream: AsyncIterable<string>, now: () => number = () => performance.now()) {
  const t0 = now(); let ttftMs: number | null = null, text = '';
  for await (const p of stream) { if (ttftMs === null) ttftMs = now() - t0; text += p; }
  return { text, ttftMs, totalMs: now() - t0 };
}

/** SSE server: GET /chat?q=... sends the answer as events; cancels the model if the client leaves. */
export function createServer(llm: LLMStream) {
  return http.createServer(async (req, res) => {
    if (req.method !== 'GET' || !req.url?.startsWith('/chat')) { res.writeHead(404).end(); return; }
    const question = new URL(req.url, 'http://localhost').searchParams.get('q') ?? '';
    const ac = new AbortController(); res.on('close', () => ac.abort());                    // client left: stop generating (and paying)
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    try {
      for await (const piece of llm.chatStream([{ role: 'user', content: question }], { signal: ac.signal })) {
        if (!res.write(`data: ${JSON.stringify({ t: piece })}\n\n`)) await new Promise(r => res.once('drain', r));    // backpressure
      }
      res.write('event: end\ndata: {}\n\n');
    } catch {
      if (!ac.signal.aborted) res.write(`event: fail\ndata: ${JSON.stringify({ message: 'Failed to generate the response' })}\n\n`);
    } finally { res.end(); }
  });
}
