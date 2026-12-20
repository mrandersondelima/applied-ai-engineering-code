// src/platform/observability.ts
import { randomUUID } from 'node:crypto';

export type Labels = Record<string, string>;
const key = (name: string, r: Labels) => `${name}{${Object.keys(r).sort().map(k => `${k}="${r[k]}"`).join(',')}}`;

export class Metrics {
  private counters = new Map<string, number>();
  private samples = new Map<string, number[]>();
  count(name: string, r: Labels = {}, n = 1) { const k = key(name, r); this.counters.set(k, (this.counters.get(k) ?? 0) + n); }
  observe(name: string, value: number, r: Labels = {}) { const k = key(name, r); const a = this.samples.get(k) ?? []; a.push(value); this.samples.set(k, a); }
  value(name: string, r: Labels = {}) { return this.counters.get(key(name, r)) ?? 0; }
  /** Nearest-rank percentile (enough to explain the concept; in production use histograms with buckets). */
  percentile(name: string, p: number, r: Labels = {}): number {
    const a = [...(this.samples.get(key(name, r)) ?? [])].sort((x, y) => x - y);
    if (!a.length) return NaN;
    return a[Math.min(a.length - 1, Math.max(0, Math.ceil((p / 100) * a.length) - 1))];
  }
  sumOf(name: string, r: Labels = {}) { return (this.samples.get(key(name, r)) ?? []).reduce((s, x) => s + x, 0); }
}

export interface Span { id: string; parentId?: string; traceId: string; name: string; startMs: number; endMs?: number; attributes: Record<string, string | number | boolean>; error?: string }

export class Tracer {
  readonly spans: Span[] = [];
  constructor(private now: () => number = Date.now) {}
  /** Runs `fn` inside a span. The trace and the parent come from the context passed explicitly (simple and testable). */
  async span<T>(name: string, ctx: { traceId: string; parentId?: string }, fn: (s: Span) => Promise<T>, attributes: Span['attributes'] = {}): Promise<T> {
    const s: Span = { id: randomUUID().slice(0, 8), parentId: ctx.parentId, traceId: ctx.traceId, name, startMs: this.now(), attributes: { ...attributes } };
    this.spans.push(s);
    try { return await fn(s); }
    catch (e) { s.error = e instanceof Error ? e.message : String(e); throw e; }
    finally { s.endMs = this.now(); }
  }
  ofTrace(traceId: string) { return this.spans.filter(s => s.traceId === traceId); }
  /** Prints the tree of a trace, with the duration of each segment (useful when debugging). */
  tree(traceId: string): string {
    const all = this.ofTrace(traceId); const lines: string[] = [];
    const rec = (parentId: string | undefined, level: number) => {
      for (const s of all.filter(x => x.parentId === parentId)) {
        lines.push(`${'  '.repeat(level)}${s.name} ${((s.endMs ?? s.startMs) - s.startMs)}ms${s.error ? ' ERROR: ' + s.error : ''}`);
        rec(s.id, level + 1);
      }
    };
    rec(undefined, 0); return lines.join('\n');
  }
}

/** Structured log (JSON, one line per event). Masks sensitive fields BEFORE writing. */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export function createLogger(out: (line: string) => void, mask: (s: string) => string, base: Record<string, unknown> = {}) {
  const log = (level: LogLevel, msg: string, fields: Record<string, unknown> = {}) => {
    const clean = Object.fromEntries(Object.entries({ ...base, ...fields }).map(([k, v]) => [k, typeof v === 'string' ? mask(v) : v]));
    out(JSON.stringify({ ts: new Date().toISOString(), level, msg: mask(msg), ...clean }));
  };
  return { debug: (m: string, c?: Record<string, unknown>) => log('debug', m, c), info: (m: string, c?: Record<string, unknown>) => log('info', m, c), warn: (m: string, c?: Record<string, unknown>) => log('warn', m, c), error: (m: string, c?: Record<string, unknown>) => log('error', m, c) };
}
