// src/governance/policies.ts
export interface Context { [key: string]: unknown }
export interface Policy {
  id: string; description: string; source: string;            // source: regulation, internal policy, or contract (for audit)
  severity: 'blocks' | 'warns';
  applies?: (c: Context) => boolean;                          // when the policy applies (default: always)
  check: (c: Context) => { ok: boolean; detail?: string };
}
export interface PolicyResult { policy: string; severity: Policy['severity']; ok: boolean; notApplicable: boolean; detail?: string; source: string }

export function evaluate(policies: Policy[], c: Context): { results: PolicyResult[]; approved: boolean } {
  const results = policies.map(p => {
    if (p.applies && !p.applies(c)) return { policy: p.id, severity: p.severity, ok: true, notApplicable: true, source: p.source };
    let r; try { r = p.check(c); } catch (e) { r = { ok: false, detail: `Error while checking: ${(e as Error).message}` }; }   // failure to check = fail (fail-closed)
    return { policy: p.id, severity: p.severity, ok: r.ok, notApplicable: false, detail: r.detail, source: p.source };
  });
  return { results, approved: results.every(x => x.ok || x.severity === 'warns') };
}

// Example policies for Store Plus
const list = (v: unknown): string[] => Array.isArray(v) ? v.map(String) : [];
export const GATE_POLICIES: Policy[] = [
  { id: 'P-001', description: 'A production change needs at least 2 approvers other than the author', source: 'Internal change policy v3', severity: 'blocks',
    check: c => { const ap = new Set(list(c.approvers)); ap.delete(String(c.author)); return { ok: ap.size >= 2, detail: `${ap.size} valid approver(s)` }; } },
  { id: 'P-002', description: 'Projects with personal data require an approved data protection impact assessment (DPIA)', source: 'GDPR, Art. 35 (impact assessment for high-risk processing)', severity: 'blocks',
    applies: c => c.personalDataProcessing === true,
    check: c => ({ ok: c.dpiaStatus === 'approved', detail: `DPIA: ${String(c.dpiaStatus ?? 'nonexistent')}` }) },
  { id: 'P-003', description: 'Prioritized items must have acceptance criteria', source: 'Team DoR', severity: 'warns',
    check: c => { const missing = list(c.itemsWithoutCriteria); return { ok: missing.length === 0, detail: missing.length ? `Without criteria: ${missing.join(', ')}` : undefined }; } },
  { id: 'P-004', description: 'Every critical risk needs an owner and a mitigation', source: 'Risk policy', severity: 'blocks',
    check: c => { const missing = list(c.criticalRisksWithoutOwnerOrMitigation); return { ok: missing.length === 0, detail: missing.join(', ') || undefined }; } }
];
