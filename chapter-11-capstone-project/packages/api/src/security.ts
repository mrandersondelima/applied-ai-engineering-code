// packages/api/src/security.ts
import { createHash, randomBytes } from 'node:crypto';

export const hashKey = (key: string) => createHash('sha256').update(key).digest('hex');
export const generateKey = () => `lb_${randomBytes(32).toString('base64url')}`;

export interface ApiKeys { resolve(key: string): Promise<{ tenantId: string } | undefined> }

export class MemoryApiKeys implements ApiKeys {
  private byHash = new Map<string, string>();
  register(key: string, tenantId: string) { this.byHash.set(hashKey(key), tenantId); }
  revoke(key: string) { this.byHash.delete(hashKey(key)); }
  async resolve(key: string) {
    const t = this.byHash.get(hashKey(key));
    return t ? { tenantId: t } : undefined;
  }
}

export class RateLimiter {
  private buckets = new Map<string, { tokens: number; last: number }>();
  constructor(private capacity: number, private refillPerSecond: number, private now: () => number = Date.now) {}

  attempt(key: string): { allowed: boolean; retryInSec: number } {
    const t = this.now();
    const b = this.buckets.get(key) ?? { tokens: this.capacity, last: t };
    b.tokens = Math.min(this.capacity, b.tokens + ((t - b.last) / 1000) * this.refillPerSecond);
    b.last = t;
    this.buckets.set(key, b);
    if (b.tokens >= 1) { b.tokens -= 1; return { allowed: true, retryInSec: 0 }; }
    return { allowed: false, retryInSec: Math.ceil((1 - b.tokens) / this.refillPerSecond) };
  }
}

/** Monthly usage in memory (the real version writes to the `usage` table). */
export class MemoryUsage {
  private byTenant = new Map<string, { questions: number; costUsd: number }>();
  record(tenantId: string, costUsd: number) {
    const u = this.byTenant.get(tenantId) ?? { questions: 0, costUsd: 0 };
    u.questions += 1; u.costUsd += costUsd;
    this.byTenant.set(tenantId, u);
  }
  summary(tenantId: string) { return { ...(this.byTenant.get(tenantId) ?? { questions: 0, costUsd: 0 }) }; }
}
