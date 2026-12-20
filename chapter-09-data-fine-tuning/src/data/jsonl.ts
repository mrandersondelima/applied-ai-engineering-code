// src/data/jsonl.ts
import { createReadStream, createWriteStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { once } from 'node:events';

export type JsonlLine<T> = { line: number; value: T } | { line: number; error: string };

export async function* readJSONL<T = unknown>(path: string): AsyncGenerator<JsonlLine<T>> {
  const rl = createInterface({ input: createReadStream(path, { encoding: 'utf8' }), crlfDelay: Infinity });
  let n = 0;
  for await (const text of rl) {
    n++;
    if (!text.trim()) continue;                                  // ignores blank lines
    try { yield { line: n, value: JSON.parse(text) as T }; }
    catch (e) { yield { line: n, error: e instanceof Error ? e.message : 'Invalid JSON' }; }
  }
}

export async function writeJSONL(path: string, items: Iterable<unknown> | AsyncIterable<unknown>): Promise<number> {
  const output = createWriteStream(path, { encoding: 'utf8' });
  let n = 0;
  for await (const item of items as AsyncIterable<unknown>) {
    if (!output.write(JSON.stringify(item) + '\n')) await once(output, 'drain');   // respects write backpressure
    n++;
  }
  output.end(); await once(output, 'finish');
  return n;
}
