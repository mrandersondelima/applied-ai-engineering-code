// src/data/audit.ts
import { ChatExample } from './schema.js';
import { estimateTokens } from './cleaning.js';
import { hashText, normalizeForDedup } from './dedup.js';

export interface AuditReport {
  total: number; invalid: { index: number; reason: string }[];
  tokens: { min: number; max: number; mean: number; total: number }; aboveLimit: number[];
}

const textOf = (e: ChatExample) => e.messages.map(m => m.content).join('\n');

export function audit(examples: unknown[], tokenLimit: number): AuditReport {
  const invalid: AuditReport['invalid'] = [], aboveLimit: number[] = [], sizes: number[] = [];
  examples.forEach((raw, index) => {
    const r = ChatExample.safeParse(raw);
    if (!r.success) { invalid.push({ index, reason: r.error.issues.map(i => i.message).join('; ') }); return; }
    const n = estimateTokens(textOf(r.data)); sizes.push(n);
    if (n > tokenLimit) aboveLimit.push(index);
  });
  const total = sizes.reduce((s, x) => s + x, 0);
  return { total: examples.length, invalid, aboveLimit, tokens: { min: Math.min(...sizes, Infinity), max: Math.max(...sizes, 0), mean: sizes.length ? total / sizes.length : 0, total } };
}

/** Inputs (user messages) that appear in both sets, after normalizing. It must be empty. */
export function leakage(train: ChatExample[], test: ChatExample[]): string[] {
  const key = (e: ChatExample) => hashText(normalizeForDedup(e.messages.filter(m => m.role === 'user').map(m => m.content).join(' ')));
  const inTrain = new Set(train.map(key));
  return test.filter(e => inTrain.has(key(e))).map(e => e.messages.filter(m => m.role === 'user').map(m => m.content).join(' '));
}
