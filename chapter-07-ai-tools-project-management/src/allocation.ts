// src/allocation.ts
export interface Allocation { person: string; activity: string; start: number; end: number; percent: number }   // days, [start, end)

export function overloads(alloc: Allocation[], limit = 1.0) {
  const events = new Map<string, Map<number, number>>();
  for (const a of alloc) for (let d = a.start; d < a.end; d++) {
    const m = events.get(a.person) ?? new Map<number, number>(); m.set(d, (m.get(d) ?? 0) + a.percent); events.set(a.person, m);
  }
  const out: { person: string; day: number; load: number }[] = [];
  for (const [person, m] of events) for (const [day, load] of m) if (load > limit + 1e-9) out.push({ person, day, load: +load.toFixed(2) });
  return out.sort((a, b) => a.person.localeCompare(b.person) || a.day - b.day);
}

/** Groups consecutive overload days into periods for clearer reading. */
export function overloadPeriods(s: ReturnType<typeof overloads>) {
  const out: { person: string; from: number; to: number; maxLoad: number }[] = [];
  for (const x of s) { const u = out.at(-1); if (u && u.person === x.person && x.day === u.to + 1) { u.to = x.day; u.maxLoad = Math.max(u.maxLoad, x.load); } else out.push({ person: x.person, from: x.day, to: x.day, maxLoad: x.load }); }
  return out;
}
