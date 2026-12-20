// src/roadmap.ts
export interface RoadmapItem { id: string; title: string; result: string; metric: string; horizon: 'now' | 'next' | 'later'; effort: number }

/** Distributes the items, already ordered by priority, across the horizons according to capacity per sprint. */
export function buildRoadmap(sorted: { id: string; title: string; effort: number; result?: string; metric?: string }[], capacityPerSprint: number, sprintsNow = 2, sprintsNext = 3): RoadmapItem[] {
  const limitNow = capacityPerSprint * sprintsNow, limitNext = limitNow + capacityPerSprint * sprintsNext;
  let accumulated = 0;
  return sorted.map(i => {
    accumulated += i.effort;
    const horizon = accumulated <= limitNow ? 'now' : accumulated <= limitNext ? 'next' : 'later';
    return { id: i.id, title: i.title, result: i.result ?? '(to be defined)', metric: i.metric ?? '(to be defined)', horizon, effort: i.effort };
  });
}
