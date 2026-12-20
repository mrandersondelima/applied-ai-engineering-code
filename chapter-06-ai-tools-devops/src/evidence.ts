// src/evidence.ts
export interface Control { id: string; description: string; standards: string[]; verify(): Promise<{ ok: boolean; detail: string; data?: unknown }> }

export async function collectEvidence(controls: Control[]) {
  const when = new Date().toISOString();
  const items = [];
  for (const c of controls) {
    try { const r = await c.verify(); items.push({ control: c.id, standards: c.standards, description: c.description, ...r, when }); }
    catch (e) { items.push({ control: c.id, standards: c.standards, description: c.description, ok: false, detail: `Failed to verify: ${(e as Error).message}`, when }); }
  }
  return items;                                    // store in an immutable, versioned location
}

// example control: every change to main in the last 30 days came in through an approved PR
export const prControl = (listMerges: () => Promise<{ sha: string; viaPR: boolean; approvals: number }[]>): Control => ({
  id: 'CHG-01', description: 'Changes to the main branch go through a PR with at least 1 approval', standards: ['SOC2 CC8.1', 'ISO27001 A.8.32'],
  async verify() {
    const m = await listMerges(); const bad = m.filter(x => !x.viaPR || x.approvals < 1);
    return { ok: bad.length === 0, detail: `${m.length} merges, ${bad.length} without an approved PR`, data: bad.map(r => r.sha) };
  }
});
