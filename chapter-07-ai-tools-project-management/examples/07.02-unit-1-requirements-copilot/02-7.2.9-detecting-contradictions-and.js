export function numbersByContext(stories: StoryT[]) {
  const map = new Map<string, Set<string>>();
  for (const h of stories) {
    const text = [h.want, ...h.criteria.flatMap(c => [...c.given, ...c.when, ...c.then])].join(' ');
    for (const m of text.matchAll(/([a-z]+(?:\s+[a-z]+)?)\s+(?:in\s+|of\s+|within\s+|up to\s+)?(\d+)\s*(min|h|hours|days|%|s)\b/gi)) {
      const k = m[1].toLowerCase(); map.set(k, (map.get(k) ?? new Set()).add(`${m[2]} ${m[3]}`));
    }
  }
  return [...map].filter(([, v]) => v.size > 1).map(([context, v]) => ({ context, values: [...v] }));   // suspected contradictions
}
