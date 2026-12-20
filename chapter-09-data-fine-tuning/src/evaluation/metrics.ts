// src/evaluation/metrics.ts
export const INVALID = '__invalid__';

export interface ConfusionMatrix { classes: string[]; columns: string[]; m: number[][] }

/** Rows: expected classes. Columns: predicted classes plus one column for invalid or out-of-class outputs. */
export function confusionMatrix(expected: string[], predicted: string[], classes: string[]): ConfusionMatrix {
  if (expected.length !== predicted.length) throw new Error('Lists of different sizes');
  const columns = [...classes, INVALID];
  const m = classes.map(() => columns.map(() => 0));
  expected.forEach((e, i) => {
    const row = classes.indexOf(e);
    if (row < 0) throw new Error(`Unknown expected class: ${e}`);
    const c = classes.indexOf(predicted[i]);
    m[row][c < 0 ? classes.length : c]++;
  });
  return { classes, columns, m };
}

export interface ClassMetrics { label: string; tp: number; support: number; predicted: number; precision: number; recall: number; f1: number }

export function metricsPerClass(mc: ConfusionMatrix): ClassMetrics[] {
  return mc.classes.map((label, k) => {
    const tp = mc.m[k][k];
    const support = mc.m[k].reduce((a, b) => a + b, 0);
    const predicted = mc.m.reduce((s, row) => s + row[k], 0);
    const precision = predicted === 0 ? 0 : tp / predicted;
    const recall = support === 0 ? 0 : tp / support;
    const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
    return { label, tp, support, predicted, precision, recall, f1 };
  });
}

export function summary(ms: ClassMetrics[]) {
  const total = ms.reduce((s, x) => s + x.support, 0);
  return {
    accuracy: total === 0 ? 0 : ms.reduce((s, x) => s + x.tp, 0) / total,
    macroF1: ms.reduce((s, x) => s + x.f1, 0) / ms.length,
    weightedF1: total === 0 ? 0 : ms.reduce((s, x) => s + x.f1 * x.support, 0) / total
  };
}

export function normalize(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/** Word-overlap F1 (with multiplicity) between the expected text and the obtained one. */
export function tokenF1(expected: string, obtained: string): number {
  const a = normalize(expected).split(' ').filter(Boolean);
  const b = normalize(obtained).split(' ').filter(Boolean);
  if (a.length === 0 && b.length === 0) return 1;
  if (a.length === 0 || b.length === 0) return 0;
  const counts = new Map<string, number>();
  for (const t of a) counts.set(t, (counts.get(t) ?? 0) + 1);
  let common = 0;
  for (const t of b) { const n = counts.get(t) ?? 0; if (n > 0) { common++; counts.set(t, n - 1); } }
  if (common === 0) return 0;
  const p = common / b.length, r = common / a.length;
  return (2 * p * r) / (p + r);
}

export interface Extraction { type: string; order: string | null; urgency: string }
export interface ItemResult { valid: boolean; typeOk: boolean; urgencyOk: boolean; orderOk: boolean; exact: boolean; predictedType: string }

/** Evaluates the model's raw output (text) against the answer key. Output that is not JSON with a valid schema counts as a total error. */
export function evaluateExtraction(expected: Extraction, raw: string): ItemResult {
  let o: unknown;
  try { o = JSON.parse(raw.trim()); } catch { o = null; }
  const rec = o as Record<string, unknown> | null;
  const ok = typeof o === 'object' && o !== null && typeof rec!.type === 'string' && typeof rec!.urgency === 'string' && (typeof rec!.order === 'string' || rec!.order === null);
  if (!ok) return { valid: false, typeOk: false, urgencyOk: false, orderOk: false, exact: false, predictedType: INVALID };
  const x = o as Extraction;
  const typeOk = x.type === expected.type, urgencyOk = x.urgency === expected.urgency;
  const orderOk = (x.order === null ? null : x.order.trim()) === (expected.order === null ? null : expected.order.trim());
  return { valid: true, typeOk, urgencyOk, orderOk, exact: typeOk && urgencyOk && orderOk, predictedType: x.type };
}
