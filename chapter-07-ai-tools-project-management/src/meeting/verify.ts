// src/meeting/verify.ts
import type { ExtractionT } from './extraction.js';
import type { Meeting } from './types.js';

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Resolves common relative deadlines in English from the meeting date (YYYY-MM-DD). Returns null if it cannot. */
export function resolveDeadline(text: string | null, meetingDate: string): string | null {
  if (!text) return null;
  const t = norm(text);
  const base = new Date(meetingDate + 'T12:00:00Z');
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const add = (n: number) => { const d = new Date(base); d.setUTCDate(d.getUTCDate() + n); return d; };
  if (/\btoday\b/.test(t)) return iso(base);
  if (/\btomorrow\b/.test(t)) return iso(add(1));
  const days: Record<string, number> = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };
  for (const [name, target] of Object.entries(days)) {
    if (new RegExp(`\\b${name}\\b`).test(t)) {
      let delta = (target - base.getUTCDay() + 7) % 7;
      if (delta === 0) delta = 7;                       // "by Friday" said on a Friday = next Friday (convention; confirm)
      if (/next week/.test(t)) delta += delta <= 7 - base.getUTCDay() ? 0 : 0;
      return iso(add(delta));
    }
  }
  const slash = text.match(/\b(\d{1,2})\/(\d{1,2})\b/);   // m/d in the original text (US convention): norm() removes the slash
  const ord = t.match(/\b(\d{1,2})(?:st|nd|rd|th)\b/);       // "the 5th"
  if (slash || ord) {
    const day = slash ? +slash[2] : +ord![1];
    const month = slash ? +slash[1] : base.getUTCMonth() + 1; const year = base.getUTCFullYear();
    let d = new Date(Date.UTC(year, month - 1, day, 12));
    if (d.getUTCMonth() !== month - 1) return null;       // invalid date (e.g., 2/31)
    if (d < base) {
      // only the day ('the 5th') → next month; explicit month and day ('3/5') → next year
      d = slash ? new Date(Date.UTC(year + 1, month - 1, day, 12)) : new Date(Date.UTC(year, month, day, 12));
      if (d.getUTCDate() !== day) return null;           // the next month does not have that day
    }
    return iso(d);
  }
  return null;                                          // "soon", "when we can": no date
}

export interface Problem { type: string; item: string; detail: string }

export function verifyExtraction(e: ExtractionT, m: Meeting, from: number, to: number) {
  const problems: Problem[] = []; const names = new Set(m.participants.map(norm));
  const checkSources = (label: string, f: number[]) => { for (const i of f) if (i < from || i >= to) problems.push({ type: 'invalid-source', item: label, detail: `utterance ${i} outside block ${from}-${to - 1}` }); };
  for (const d of e.decisions) checkSources(d.text, d.sources);
  for (const a of e.actions) {
    checkSources(a.description, a.sources);
    if (a.owner && !names.has(norm(a.owner))) problems.push({ type: 'unknown-owner', item: a.description, detail: a.owner });
    if (a.owner) {
      const linked = a.sources.some(i => m.utterances[i] && (norm(m.utterances[i].speaker) === norm(a.owner!) || norm(m.utterances[i].text).includes(norm(a.owner!).split(' ')[0])));
      if (!linked) problems.push({ type: 'unsupported-attribution', item: a.description, detail: `no source links ${a.owner} to the action` });
    }
  }
  for (const x of e.risks) checkSources(x.text, x.sources);
  for (const x of e.questions) checkSources(x.text, x.sources);
  return problems;
}

const tokens = (s: string) => new Set(norm(s).split(' ').filter(w => w.length > 3));
export const jaccard = (a: string, b: string) => { const A = tokens(a), B = tokens(b); const i = [...A].filter(x => B.has(x)).length; return i / (A.size + B.size - i || 1); };

/** Removes nearly identical items coming from overlapping blocks. */
export function dedupe<T extends { sources: number[] }>(items: T[], text: (x: T) => string, threshold = 0.6): T[] {
  const out: T[] = [];
  for (const x of items) {
    const dup = out.find(y => jaccard(text(x), text(y)) >= threshold || x.sources.some(f => y.sources.includes(f)) && jaccard(text(x), text(y)) >= 0.4);
    if (dup) dup.sources = [...new Set([...dup.sources, ...x.sources])].sort((a, b) => a - b); else out.push({ ...x });
  }
  return out;
}
