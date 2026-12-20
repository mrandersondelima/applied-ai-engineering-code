export function brokenDependencies(items: RoadmapItem[], depends: Record<string, string[]>) {
  const order = { now: 0, next: 1, later: 2 } as const;
  const h = new Map(items.map(i => [i.id, order[i.horizon]]));
  const out: string[] = [];
  for (const [id, deps] of Object.entries(depends)) for (const d of deps) if ((h.get(d) ?? 0) > (h.get(id) ?? 0)) out.push(`${id} (${items.find(i => i.id === id)?.horizon}) depends on ${d} (${items.find(i => i.id === d)?.horizon})`);
  return out;
}
