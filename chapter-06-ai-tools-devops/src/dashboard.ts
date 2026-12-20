// src/dashboard.ts
import * as z from 'zod/v4';

export const Spec = z.object({
  title: z.string().min(3).max(80),
  panels: z.array(z.object({
    title: z.string().max(80),
    expr: z.string().min(3),
    unit: z.enum(['percentunit', 's', 'reqps', 'bytes', 'short']),
    type: z.enum(['timeseries', 'stat']).default('timeseries')
  })).min(1).max(12)
});
export type SpecT = z.infer<typeof Spec>;

export function buildDashboard(spec: SpecT, datasourceUid = 'prometheus') {
  return {
    title: spec.title, tags: ['ai-generated', 'review'], timezone: 'browser', schemaVersion: 39, refresh: '30s',
    time: { from: 'now-3h', to: 'now' },
    panels: spec.panels.map((p, i) => ({
      id: i + 1, type: p.type, title: p.title,
      gridPos: { x: (i % 2) * 12, y: Math.floor(i / 2) * 8, w: 12, h: 8 },
      datasource: { type: 'prometheus', uid: datasourceUid },
      fieldConfig: { defaults: { unit: p.unit }, overrides: [] },
      targets: [{ refId: 'A', expr: p.expr, legendFormat: '{{route}}' }]
    }))
  };
}
