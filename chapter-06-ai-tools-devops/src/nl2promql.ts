// src/nl2promql.ts
import type { LLM } from './llm.js';

export interface MetricCatalog { name: string; type: 'counter' | 'gauge' | 'histogram'; labels: string[]; help: string }

export async function askPromQL(llm: LLM, prom: string, catalog: MetricCatalog[], question: string) {
  const r = await llm.chat([
    { role: 'system', content:
      `You convert questions into PromQL. Use ONLY these metrics and labels:\n${catalog.map(m => `- ${m.name} (${m.type}) labels: ${m.labels.join(', ')} — ${m.help}`).join('\n')}\n` +
      `Rules: rate() only on counters; histogram_quantile requires sum by (le); windows between 1m and 1h; do not use an unanchored regex on a label.\n` +
      `Respond with JSON {"promql":"...","explanation":"..."}.` },
    { role: 'user', content: question }
  ]);
  const { promql, explanation } = JSON.parse(r.content.match(/\{[\s\S]*\}/)?.[0] ?? '{}') as { promql?: string; explanation?: string };
  if (!promql) throw new Error('No query');

  // 1) the metrics used must exist in the catalog
  const names = new Set(catalog.map(m => m.name));
  const used = (promql.match(/[a-zA-Z_:][a-zA-Z0-9_:]*(?=\s*[{\[(]|\s*$|\s*[)+\-*/])/g) ?? [])
    .filter(t => /_(total|bucket|seconds|bytes|count|sum)$|^[a-z]+_[a-z_]+$/.test(t));
  const unknown = used.filter(t => !names.has(t) && !FUNCTIONS.has(t) && !LABELS.has(t));
  if (unknown.length) throw new Error(`Metrics outside the catalog: ${[...new Set(unknown)].join(', ')}`);

  // 2) Prometheus really validates the syntax (instant query, with a short timeout)
  const url = `${prom}/api/v1/query?query=${encodeURIComponent(promql)}&timeout=5s`;
  const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
  const j: any = await resp.json();
  if (j.status !== 'success') throw new Error(`Prometheus rejected it: ${j.error}`);
  return { promql, explanation, sample: j.data.result.slice(0, 5) };
}

const FUNCTIONS = new Set(['rate', 'irate', 'increase', 'sum', 'avg', 'max', 'min', 'topk', 'histogram_quantile', 'avg_over_time', 'max_over_time', 'predict_linear', 'by', 'without']);
const LABELS = new Set(['app', 'status', 'route', 'le', 'namespace', 'pod']);
