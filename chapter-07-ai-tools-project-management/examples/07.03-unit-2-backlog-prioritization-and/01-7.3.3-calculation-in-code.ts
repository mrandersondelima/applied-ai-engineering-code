/** How much does each assumption need to change for the item to move up a position? */
export function sensitivity(items: RiceItem[], id: string, variation = 0.2) {
  const base = sortBy(items, rice).map(x => x.item.id);
  const fields: (keyof Pick<RiceItem, 'reach' | 'impact' | 'confidence' | 'effort'>)[] = ['reach', 'impact', 'confidence', 'effort'];
  return fields.map(c => {
    const simulated = items.map(i => i.id === id ? { ...i, [c]: c === 'effort' ? i[c] * (1 - variation) : Math.min(c === 'confidence' ? 1 : Infinity, i[c] * (1 + variation)) } : i);
    const next = sortBy(simulated, rice).map(x => x.item.id);
    return { field: c, positionBefore: base.indexOf(id) + 1, positionAfter: next.indexOf(id) + 1 };
  });
}
