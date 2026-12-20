// src/detector-service.ts   (npm i express prom-client)
import express from 'express';
import client from 'prom-client';
import { detect, robustScore } from './detector.js';

const score = new client.Gauge({ name: 'anomaly_score', help: 'Current robust score', labelNames: ['metric'] });
const active  = new client.Gauge({ name: 'anomaly_active',  help: '1 if there is a persistent anomaly', labelNames: ['metric'] });

const TARGETS: Record<string, string> = {
  rate_5xx: 'sum(rate(http_requests_total{app="api",status=~"5.."}[2m])) / sum(rate(http_requests_total{app="api"}[2m]))',
  latency_p95: 'histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket{app="api"}[2m])))'
};

async function getSeries(prom: string, expr: string, hours = 3, step = 60): Promise<number[]> {
  const end = Math.floor(Date.now() / 1000), start = end - hours * 3600;
  const u = `${prom}/api/v1/query_range?query=${encodeURIComponent(expr)}&start=${start}&end=${end}&step=${step}`;
  const j: any = await (await fetch(u, { signal: AbortSignal.timeout(10_000) })).json();
  if (j.status !== 'success') throw new Error(j.error);
  return (j.data.result[0]?.values ?? []).map((p: [number, string]) => Number(p[1])).filter(Number.isFinite);
}

export async function cycle(prom: string) {
  for (const [name, expr] of Object.entries(TARGETS)) {
    try {
      const s = await getSeries(prom, expr);
      if (s.length < 70) continue;                                  // little history: does not decide
      score.set({ metric: name }, robustScore(s.slice(-61, -1), s.at(-1)!));
      active.set({ metric: name }, detect(s.slice(-10), { window: 5, limit: 4, minConsecutive: 3 }).length ? 1 : 0);
    } catch (e) { console.error(JSON.stringify({ event: 'detector-failure', metric: name, error: (e as Error).message })); }
  }
}

const app = express();
app.get('/metrics', async (_q, r) => { r.type(client.register.contentType).send(await client.register.metrics()); });
if (process.env.PROMETHEUS_URL) { setInterval(() => cycle(process.env.PROMETHEUS_URL!), 30_000); app.listen(9102); }
