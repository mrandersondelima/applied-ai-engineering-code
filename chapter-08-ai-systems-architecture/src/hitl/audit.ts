// src/hitl/audit.ts
import { createHash } from 'node:crypto';

/** JSON with sorted keys, so the hash is stable. Ignores `undefined`. */
export const canonicalJson = (v: unknown): string => {
  if (Array.isArray(v)) return `[${v.map(canonicalJson).join(',')}]`;
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).filter(k => o[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${canonicalJson(o[k])}`).join(',')}}`;
  }
  return JSON.stringify(v);
};

/** Masks SSNs and emails in any text inside the data. */
export const maskPII = (d: Record<string, unknown>): Record<string, unknown> =>
  JSON.parse(JSON.stringify(d, (_k, v) => typeof v === 'string'
    ? v.replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[SSN]').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[EMAIL]')
    : v));

export interface AuditEvent { seq: number; at: string; type: string; actor: string; taskId?: string; data: Record<string, unknown>; prevHash: string; hash: string }
const sha = (x: unknown) => createHash('sha256').update(canonicalJson(x)).digest('hex');

export class AuditTrail {
  private events: AuditEvent[] = [];
  constructor(private o: { now?: () => Date; mask?: (d: Record<string, unknown>) => Record<string, unknown> } = {}) {}

  log(type: string, actor: string, data: Record<string, unknown>, taskId?: string): AuditEvent {
    const prevHash = this.events.at(-1)?.hash ?? 'GENESIS';
    const base = { seq: this.events.length + 1, at: (this.o.now?.() ?? new Date()).toISOString(), type, actor, taskId, data: (this.o.mask ?? maskPII)(data), prevHash };
    const e: AuditEvent = { ...base, hash: sha(base) };
    this.events.push(e); return e;
  }
  /** Recomputes the chain. Detects a change or removal in the middle; to detect a cut at the END, anchor the last hash outside the system. */
  verify(): { intact: boolean; firstInvalid?: number } {
    let previous = 'GENESIS';
    for (const e of this.events) {
      const { hash, ...base } = e;
      if (e.prevHash !== previous || sha(base) !== hash) return { intact: false, firstInvalid: e.seq };
      previous = hash;
    }
    return { intact: true };
  }
  query(f: { taskId?: string; type?: string; actor?: string } = {}) {
    return this.events.filter(e => (!f.taskId || e.taskId === f.taskId) && (!f.type || e.type === f.type) && (!f.actor || e.actor === f.actor));
  }
  get lastHash() { return this.events.at(-1)?.hash ?? 'GENESIS'; }
  get all(): readonly AuditEvent[] { return this.events; }
}
