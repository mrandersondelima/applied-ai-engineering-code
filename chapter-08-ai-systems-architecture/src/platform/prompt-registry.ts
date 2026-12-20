// src/platform/prompt-registry.ts
export interface PromptVersion { version: string; text: string; fraction?: number }        // fraction: share of the traffic (0 to 1) in the canary

const hash32 = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const bucket = (key: string) => hash32(key) / 0x100000000;                    // deterministic in [0, 1)

export class PromptRegistry {
  private m = new Map<string, { stable: PromptVersion; canary?: PromptVersion; history: PromptVersion[] }>();
  private get(name: string) { const e = this.m.get(name); if (!e) throw new Error(`Nonexistent prompt: ${name}`); return e; }

  publishStable(name: string, version: string, text: string) {
    const v = { version, text }, e = this.m.get(name);
    if (e) { e.history.push(e.stable); e.stable = v; e.canary = undefined; } else this.m.set(name, { stable: v, history: [] });
  }
  startCanary(name: string, version: string, text: string, fraction: number) {
    if (fraction <= 0 || fraction > 1) throw new Error('The fraction must be between 0 (exclusive) and 1'); this.get(name).canary = { version, text, fraction };
  }
  promote(name: string) { const e = this.get(name); if (!e.canary) throw new Error('There is no canary to promote'); this.publishStable(name, e.canary.version, e.canary.text); }
  /** Cancels the canary; without a canary, goes back to the previous stable version. Returns the active version after the rollback. */
  rollback(name: string): string {
    const e = this.get(name);
    if (e.canary) { e.canary = undefined; return e.stable.version; }
    const previous = e.history.pop(); if (!previous) throw new Error('There is no previous version'); e.stable = previous; return previous.version;
  }
  resolve(name: string, userKey: string): PromptVersion {
    const e = this.get(name);
    return e.canary && bucket(`${name}:${userKey}`) < (e.canary.fraction ?? 0) ? e.canary : e.stable;
  }
}
