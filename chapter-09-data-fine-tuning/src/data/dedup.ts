// src/data/dedup.ts
import { createHash } from 'node:crypto';

export const normalizeForDedup = (t: string) =>
  t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

export const hashText = (t: string) => createHash('sha256').update(t).digest('hex');

export function shingles(t: string, k = 2): Set<string> {
  const p = normalizeForDedup(t).split(' ').filter(Boolean), s = new Set<string>();
  if (p.length === 0) return s;
  if (p.length < k) { s.add(p.join(' ')); return s; }
  for (let i = 0; i <= p.length - k; i++) s.add(p.slice(i, i + k).join(' '));
  return s;
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  let inter = 0; for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

export interface Removed<T> { item: T; similarTo: number; similarity: number }

/** O(n²) in the worst case: fine up to tens of thousands of items. For millions, use MinHash with LSH. */
export function deduplicate<T>(items: T[], text: (i: T) => string, threshold = 0.85, k = 2): { kept: T[]; removed: Removed<T>[] } {
  const seen = new Map<string, number>(), kept: T[] = [], signatures: Set<string>[] = [], removed: Removed<T>[] = [];
  for (const item of items) {
    const h = hashText(normalizeForDedup(text(item)));
    if (seen.has(h)) { removed.push({ item, similarTo: seen.get(h)!, similarity: 1 }); continue; }
    const sh = shingles(text(item), k);
    let best = -1, idx = -1;
    for (let i = 0; i < signatures.length; i++) { const j = jaccard(sh, signatures[i]); if (j > best) { best = j; idx = i; } }
    if (best >= threshold) { removed.push({ item, similarTo: idx, similarity: best }); continue; }
    seen.set(h, kept.length); kept.push(item); signatures.push(sh);
  }
  return { kept, removed };
}
