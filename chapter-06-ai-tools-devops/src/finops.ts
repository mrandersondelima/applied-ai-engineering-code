// src/finops.ts
export interface CostRow { service: string; environment: string; day: string; cost: number }

export function unitCost(rows: CostRow[], requestsByService: Record<string, number>) {
  const by = new Map<string, number>();
  for (const l of rows) by.set(l.service, (by.get(l.service) ?? 0) + l.cost);
  return [...by].map(([service, cost]) => ({
    service, cost: +cost.toFixed(2),
    costPerThousandReq: requestsByService[service] ? +(1000 * cost / requestsByService[service]).toFixed(4) : null
  })).sort((a, b) => b.cost - a.cost);
}

/** Compares the current week with the previous one and highlights relevant variations. */
export function variations(rows: CostRow[], today: Date, limitPct = 20, minimum = 50) {
  const sum = (start: number, end: number) => { const m = new Map<string, number>(); for (const l of rows) { const d = (today.getTime() - new Date(l.day).getTime()) / 864e5; if (d >= start && d < end) m.set(l.service, (m.get(l.service) ?? 0) + l.cost); } return m; };
  const current = sum(0, 7), previous = sum(7, 14);
  return [...current].map(([s, c]) => { const a = previous.get(s) ?? 0; return { service: s, current: +c.toFixed(2), previous: +a.toFixed(2), deltaPct: a ? +((100 * (c - a)) / a).toFixed(1) : null }; })
    .filter(v => Math.abs(v.current - v.previous) >= minimum && (v.deltaPct === null || Math.abs(v.deltaPct) >= limitPct))
    .sort((x, y) => Math.abs(y.current - y.previous) - Math.abs(x.current - x.previous));
}
