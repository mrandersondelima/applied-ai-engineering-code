// src/schedule.ts
export interface Activity { id: string; name: string; duration: number; depends: string[] }
export interface Calculated extends Activity { es: number; ef: number; ls: number; lf: number; slack: number; critical: boolean }

export function topologicalOrder(acts: Activity[]): Activity[] {
  const byId = new Map(acts.map(a => [a.id, a])); const state = new Map<string, 0 | 1 | 2>(); const out: Activity[] = [];
  const visit = (a: Activity, trail: string[]) => {
    const s = state.get(a.id);
    if (s === 2) return;
    if (s === 1) throw new Error(`Circular dependency: ${[...trail, a.id].join(' → ')}`);
    state.set(a.id, 1);
    for (const d of a.depends) { const p = byId.get(d); if (!p) throw new Error(`${a.id} depends on ${d}, which does not exist`); visit(p, [...trail, a.id]); }
    state.set(a.id, 2); out.push(a);
  };
  for (const a of acts) visit(a, []);
  return out;
}

export function criticalPath(acts: Activity[]): { activities: Calculated[]; totalDuration: number; path: string[] } {
  const order = topologicalOrder(acts); const c = new Map<string, Calculated>();
  for (const a of order) {                                                      // forward pass
    const es = a.depends.length ? Math.max(...a.depends.map(d => c.get(d)!.ef)) : 0;
    c.set(a.id, { ...a, es, ef: es + a.duration, ls: 0, lf: 0, slack: 0, critical: false });
  }
  const total = Math.max(...[...c.values()].map(x => x.ef));
  const successors = new Map<string, string[]>(); for (const a of order) for (const d of a.depends) successors.set(d, [...(successors.get(d) ?? []), a.id]);
  for (const a of [...order].reverse()) {                                       // backward pass
    const x = c.get(a.id)!; const suc = successors.get(a.id) ?? [];
    x.lf = suc.length ? Math.min(...suc.map(s => c.get(s)!.ls)) : total;
    x.ls = x.lf - x.duration; x.slack = x.ls - x.es; x.critical = x.slack === 0;
  }
  const list = order.map(a => c.get(a.id)!);
  // rebuilds one critical path: starts from a critical activity with no critical predecessor and follows the critical successors
  const crit = list.filter(x => x.critical);
  let current = crit.find(x => !x.depends.some(d => c.get(d)!.critical)); const path: string[] = [];
  while (current) { path.push(current.id); current = crit.find(x => x.depends.includes(current!.id) && x.es === current!.ef); }
  return { activities: list, totalDuration: total, path };
}
