// src/traces.ts: self time per span and per service
export interface Span { spanId: string; parentId?: string; service: string; operation: string; durationUs: number; error: boolean }

export function bottlenecks(spans: Span[], top = 3) {
  const children = new Map<string, number>();
  for (const s of spans) if (s.parentId) children.set(s.parentId, (children.get(s.parentId) ?? 0) + s.durationUs);
  const own = spans.map(s => ({ ...s, ownUs: Math.max(0, s.durationUs - (children.get(s.spanId) ?? 0)) }));   // approximation: parallel children may add up to more than the parent
  const byService = new Map<string, number>();
  for (const s of own) byService.set(s.service, (byService.get(s.service) ?? 0) + s.ownUs);
  const total = Math.max(...spans.map(s => s.durationUs));
  return {
    topSpans: [...own].sort((a, b) => b.ownUs - a.ownUs).slice(0, top).map(s => ({ service: s.service, operation: s.operation, ms: +(s.ownUs / 1000).toFixed(1), error: s.error })),
    byServicePct: Object.fromEntries([...byService].map(([k, v]) => [k, +(100 * v / total).toFixed(1)])),
    withError: spans.filter(s => s.error).map(s => `${s.service}:${s.operation}`)
  };
}
