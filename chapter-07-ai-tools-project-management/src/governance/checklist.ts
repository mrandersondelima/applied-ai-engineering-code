// src/governance/checklist.ts
export type Origin = 'automatic' | 'manual';
export interface ChecklistItem {
  id: string; text: string; origin: Origin; required: boolean;
  verify?: (c: Record<string, unknown>) => Promise<{ ok: boolean; evidence: string }>;   // for automatic items
}
export interface ManualAnswer { itemId: string; ok: boolean; evidence: string; by: string; at: string }

export async function runChecklist(items: ChecklistItem[], context: Record<string, unknown>, manual: ManualAnswer[]) {
  const lines = [];
  for (const it of items) {
    if (it.origin === 'automatic') {
      if (!it.verify) throw new Error(`Automatic item without verification: ${it.id}`);
      let r; try { r = await it.verify(context); } catch (e) { r = { ok: false, evidence: `Error: ${(e as Error).message}` }; }
      lines.push({ id: it.id, text: it.text, required: it.required, ok: r.ok, evidence: r.evidence, by: 'system' });
    } else {
      const m = manual.find(x => x.itemId === it.id);
      const valid = !!m && m.ok && m.evidence.trim().length >= 3;               // requires evidence
      lines.push({ id: it.id, text: it.text, required: it.required, ok: valid, evidence: m?.evidence ?? '', by: m?.by ?? '' });
    }
  }
  const requiredPending = lines.filter(l => l.required && !l.ok);
  return { lines, approved: requiredPending.length === 0, requiredPending: requiredPending.map(l => l.id) };
}
