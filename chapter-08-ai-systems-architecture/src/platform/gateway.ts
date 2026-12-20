// src/platform/gateway.ts
import { countTokens } from '../kit/llm.js';

/** Token bucket: allows bursts up to `capacity` and refills `perSecond` tokens per second. */
export class TokenBucket {
  private tokens: number; private last: number;
  constructor(private capacity: number, private perSecond: number, private now: () => number = Date.now) { this.tokens = capacity; this.last = now(); }
  tryTake(cost = 1): boolean {
    const t = this.now();
    this.tokens = Math.min(this.capacity, this.tokens + ((t - this.last) / 1000) * this.perSecond); this.last = t;
    if (this.tokens >= cost) { this.tokens -= cost; return true; }
    return false;
  }
}

/** Daily quota of MODEL TOKENS per tenant (different from the rate "tokens" above). */
export class DailyQuota {
  private used = new Map<string, { day: string; tokens: number }>();
  constructor(private limit: number, private today: () => string = () => new Date().toISOString().slice(0, 10)) {}
  tryUse(tenant: string, tokens: number): { ok: boolean; remaining: number } {
    const day = this.today(), u = this.used.get(tenant), current = u && u.day === day ? u.tokens : 0;
    if (current + tokens > this.limit) return { ok: false, remaining: Math.max(0, this.limit - current) };
    this.used.set(tenant, { day, tokens: current + tokens });
    return { ok: true, remaining: this.limit - current - tokens };
  }
}

export interface Req { method: string; path: string; headers: Record<string, string>; body?: unknown; size: number; ctx: { requestId: string; tenant?: string } }
export interface Resp { status: number; body: unknown; headers?: Record<string, string> }
export type Step = (req: Req, next: () => Promise<Resp>) => Promise<Resp>;

/** Chains the steps; each one can answer on its own (and interrupt the chain) or call `next()`. */
export const compose = (steps: Step[], final: (req: Req) => Promise<Resp>) => (req: Req): Promise<Resp> => {
  const run = (i: number): Promise<Resp> => i === steps.length ? final(req) : steps[i](req, () => run(i + 1));
  return run(0);
};

const fail = (status: number, code: string, retryable: boolean, extra: Record<string, unknown> = {}): Resp => ({ status, body: { code, retryable, ...extra } });

export const withRequestId = (newId: () => string): Step => async (req, next) => {
  req.ctx.requestId = req.headers['x-request-id'] ?? newId();
  const r = await next(); return { ...r, headers: { ...r.headers, 'x-request-id': req.ctx.requestId } };
};
export const withSizeLimit = (maxBytes: number): Step => async (req, next) => req.size > maxBytes ? fail(413, 'body_too_large', false) : next();

/** Simplified: maps an opaque token to a tenant. In production: validate the signature and the claims of a JWT/OIDC. */
export const withAuth = (tokens: Map<string, string>): Step => async (req, next) => {
  const h = req.headers['authorization'] ?? '', tenant = h.startsWith('Bearer ') ? tokens.get(h.slice(7)) : undefined;
  if (!tenant) return fail(401, 'unauthenticated', false);
  req.ctx.tenant = tenant; return next();
};
export const withRateLimit = (capacity: number, perSecond: number, now?: () => number): Step => {
  const buckets = new Map<string, TokenBucket>();
  return async (req, next) => {
    const t = req.ctx.tenant!; let b = buckets.get(t); if (!b) { b = new TokenBucket(capacity, perSecond, now); buckets.set(t, b); }
    return b.tryTake() ? next() : { ...fail(429, 'rate_limited', true), headers: { 'retry-after': '1' } };
  };
};
/** Reserves an ESTIMATE of tokens (input + maximum output) before spending; reconciliation with actual usage is done afterwards. */
export const withTokenQuota = (quota: DailyQuota, estimate: (req: Req) => number): Step => async (req, next) => {
  const q = quota.tryUse(req.ctx.tenant!, estimate(req));
  return q.ok ? next() : fail(429, 'daily_quota_exceeded', false, { remaining: q.remaining });
};
export const estimateTokens = (maxOutput: number) => (req: Req) => countTokens(JSON.stringify(req.body ?? '')) + maxOutput;

// Assembly: the ORDER matters. Cheap and blocking first; authenticate before limiting by tenant.
// const app = compose([withRequestId(randomUUID), withSizeLimit(32_000), withAuth(tokens), withRateLimit(10, 5), withTokenQuota(quota, estimateTokens(1000))], handle);
