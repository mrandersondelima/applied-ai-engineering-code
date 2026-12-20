// src/meeting/types.ts
export interface Utterance { startSec: number; speaker: string; text: string }
export interface Meeting { id: string; title: string; date: string; participants: string[]; utterances: Utterance[] }

export const hhmmss = (s: number) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60); return [h, m, x].map(n => String(n).padStart(2, '0')).join(':'); };

/** Converts the transcript into numbered text, which makes it easier to cite "utterance 12". */
export function toText(utterances: Utterance[], from = 0, to = utterances.length) {
  return utterances.slice(from, to).map((f, i) => `[${from + i}] ${hhmmss(f.startSec)} ${f.speaker}: ${f.text}`).join('\n');
}

/** Joins consecutive utterances from the same speaker (transcripts tend to fragment). */
export function mergeConsecutive(utterances: Utterance[]): Utterance[] {
  const out: Utterance[] = [];
  for (const f of utterances) {
    const last = out.at(-1);
    if (last && last.speaker === f.speaker && f.startSec - last.startSec < 30) last.text += ' ' + f.text;
    else out.push({ ...f });
  }
  return out;
}

/** Splits into blocks of up to N utterances with overlap, to fit in the model's context. */
export function blocks(utterances: Utterance[], size = 60, overlap = 5) {
  const r: { from: number; to: number }[] = [];
  for (let i = 0; i < utterances.length; i += size - overlap) {
    r.push({ from: i, to: Math.min(utterances.length, i + size) });
    if (i + size >= utterances.length) break;
  }
  return r;
}
