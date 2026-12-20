// src/integrations/idempotency.ts
export interface Registry { get(key: string): Promise<{ id: string; url: string } | undefined>; set(key: string, v: { id: string; url: string }): Promise<void> }
export class InMemoryRegistry implements Registry {
  private m = new Map<string, { id: string; url: string }>();
  async get(k: string) { return this.m.get(k); } async set(k: string, v: { id: string; url: string }) { this.m.set(k, v); }
}

/** Wraps an adapter so that the same key never creates two tasks. */
import type { Board, NewTask } from './contract.js';
export function idempotent(b: Board, reg: Registry): Board {
  return {
    ...b, name: b.name,
    async createTask(t: NewTask) {
      const existing = await reg.get(t.idempotencyKey); if (existing) return { ...existing, alreadyExisted: true };
      const r = await b.createTask(t); await reg.set(t.idempotencyKey, { id: r.id, url: r.url }); return { ...r, alreadyExisted: false };
    },
    comment: (id, text) => b.comment(id, text), changeStatus: (id, s) => b.changeStatus(id, s)
  };
}
