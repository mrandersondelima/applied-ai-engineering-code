// src/governance/audit-trail.ts
import { createHash } from 'node:crypto';

export interface AuditEvent {
  when: string; system: string; modelVersion: string; decision: string;
  inputRef: string; reasons?: string[]; humanReviewer?: string;
}
export interface TrailEntry { event: AuditEvent; previousHash: string; hash: string }

const hashOf = (previous: string, e: AuditEvent) => createHash('sha256').update(previous + JSON.stringify(e)).digest('hex');

export class AuditTrail {
  private entries: TrailEntry[];
  constructor(entries: TrailEntry[] = []) { this.entries = entries; }

  add(e: AuditEvent): string {
    const previous = this.entries.length ? this.entries[this.entries.length - 1].hash : 'genesis';
    const hash = hashOf(previous, e);
    this.entries.push({ event: e, previousHash: previous, hash });
    return hash;
  }

  /** Recomputes the chain; reports the first entry that does not match. */
  verify(): { intact: boolean; firstFailure?: number } {
    let previous = 'genesis';
    for (let i = 0; i < this.entries.length; i++) {
      const x = this.entries[i];
      if (x.previousHash !== previous || x.hash !== hashOf(previous, x.event)) return { intact: false, firstFailure: i };
      previous = x.hash;
    }
    return { intact: true };
  }

  export(): TrailEntry[] { return structuredClone(this.entries); }
}
