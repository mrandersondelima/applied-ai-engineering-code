// src/multi/queue.ts
export interface Message<T = unknown> { id: string; taskId: string; type: string; body: T; attempts: number; lastFailure?: string }

export class Queue<T = unknown> {
  private pending: Message<T>[] = []; private inProgress = new Map<string, Message<T>>(); readonly dead: Message<T>[] = []; private seen = new Set<string>();
  constructor(private maxAttempts = 3) {}
  publish(m: Omit<Message<T>, 'attempts'>) { if (this.seen.has(m.id)) return false; this.seen.add(m.id); this.pending.push({ ...m, attempts: 0 }); return true; }       // deduplicates by id
  take(): Message<T> | undefined { const m = this.pending.shift(); if (m) this.inProgress.set(m.id, m); return m; }
  ack(id: string) { this.inProgress.delete(id); }                                                  // ack
  nack(id: string, error: string) {                                                                           // nack: returns it or sends it to the dead letters
    const m = this.inProgress.get(id); if (!m) return; this.inProgress.delete(id); m.attempts++; m.lastFailure = error;
    if (m.attempts >= this.maxAttempts) this.dead.push(m); else this.pending.push(m);
  }
  get size() { return this.pending.length; }
}

/** A worker that consumes the queue with limited concurrency, until it is empty. */
export async function consume<T>(queue: Queue<T>, handle: (m: Message<T>) => Promise<void>, concurrency = 3) {
  const worker = async () => { for (let m = queue.take(); m; m = queue.take()) { try { await handle(m); queue.ack(m.id); } catch (e) { queue.nack(m.id, (e as Error).message); } } };
  await Promise.all(Array.from({ length: concurrency }, worker));
}
