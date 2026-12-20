// src/governance/audit.ts
import { createHash } from 'node:crypto';

export interface AuditEvent {
  at: string; actor: { type: 'person' | 'system' | 'ai-agent'; id: string; triggeredBy?: string };
  action: string; target: string; reason?: string;
  inputs?: Record<string, string | number>;      // IDs, prompt version, model; NEVER complete personal data
  result: 'ok' | 'denied' | 'error' | 'proposed';
  approvedBy?: string;
}
export interface AuditRecord extends AuditEvent { seq: number; previousHash: string; hash: string }

const sha = (s: string) => createHash('sha256').update(s).digest('hex');
// Deterministic serialization (sorts keys) so that the hash is reproducible
const canonical = (v: unknown): string => v && typeof v === 'object' && !Array.isArray(v) ? '{' + Object.keys(v as object).sort().map(k => JSON.stringify(k) + ':' + canonical((v as Record<string, unknown>)[k])).join(',') + '}' : Array.isArray(v) ? '[' + v.map(canonical).join(',') + ']' : JSON.stringify(v);

export class AuditTrail {
  private records: AuditRecord[] = [];
  record(e: AuditEvent): AuditRecord {
    const previous = this.records.at(-1); const previousHash = previous?.hash ?? '0'.repeat(64);
    const seq = this.records.length + 1;
    const body = { ...e, seq, previousHash };
    const r: AuditRecord = { ...body, hash: sha(canonical(body)) };
    this.records.push(Object.freeze(r) as AuditRecord); return r;
  }
  verify(): { intact: boolean; firstInvalid?: number } {
    let previous = '0'.repeat(64);
    for (const r of this.records) {
      const { hash, ...body } = r;
      if (r.previousHash !== previous || sha(canonical(body)) !== hash) return { intact: false, firstInvalid: r.seq };
      previous = hash;
    }
    return { intact: true };
  }
  query(f: { target?: string; actor?: string; from?: string; to?: string }) {
    return this.records.filter(r => (!f.target || r.target === f.target) && (!f.actor || r.actor.id === f.actor) && (!f.from || r.at >= f.from) && (!f.to || r.at <= f.to));
  }
  export() { return JSON.parse(JSON.stringify(this.records)) as AuditRecord[]; }
}
