// src/prioritization.ts
export interface RiceItem { id: string; title: string; reach: number; impact: number; confidence: number; effort: number }
export interface WsjfItem { id: string; title: string; value: number; urgency: number; risk: number; size: number }

export const rice = (i: RiceItem) => i.effort > 0 ? (i.reach * i.impact * i.confidence) / i.effort : 0;
export const wsjf = (i: WsjfItem) => i.size > 0 ? (i.value + i.urgency + i.risk) / i.size : 0;

export function sortBy<T extends { id: string }>(items: T[], score: (i: T) => number) {
  return items.map(i => ({ item: i, points: +score(i).toFixed(2) })).sort((a, b) => b.points - a.points || a.item.id.localeCompare(b.item.id));   // stable tie-break by id
}

/** Validates assumptions before calculating: avoids absurd numbers and gaps. */
export function validateRICE(i: RiceItem): string[] {
  const e: string[] = [];
  if (i.confidence <= 0 || i.confidence > 1) e.push('confidence must be between 0 and 1');
  if (![0.25, 0.5, 1, 2, 3].includes(i.impact) && (i.impact < 0 || i.impact > 10)) e.push('impact outside the scale');
  if (i.effort <= 0) e.push('effort must be positive');
  if (i.reach < 0) e.push('reach cannot be negative');
  return e;
}
