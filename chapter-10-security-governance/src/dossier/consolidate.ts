// src/dossier/consolidate.ts
export type Status = 'passed' | 'failed' | 'no_evidence';
export type Severity = 'blocking' | 'condition' | 'informational';

export interface Check {
  id: string;           // e.g.: 'FAIRNESS-TPR'
  area: 'inventory' | 'explainability' | 'fairness' | 'oversight' | 'security' | 'legal' | 'costs';
  description: string;
  severity: Severity;
  status: Status;
  detail?: string;     // the measured value, a link to the evidence
}

export type Decision = 'release' | 'release_with_conditions' | 'do_not_release';

export interface Opinion {
  system: string;
  decision: Decision;
  blockers: string[];
  conditions: string[];
  noEvidence: string[];
  summary: Record<Status, number>;
}

/**
 * Rules:
 * - Any blocking check that failed OR has no evidence => do not release.
 * - Otherwise, conditions that failed or have no evidence => release with conditions.
 * - Otherwise => release.
 */
export function consolidate(system: string, checks: Check[]): Opinion {
  const summary: Record<Status, number> = { passed: 0, failed: 0, no_evidence: 0 };
  const blockers: string[] = [], conditions: string[] = [], noEvidence: string[] = [];
  for (const c of checks) {
    summary[c.status]++;
    if (c.status === 'no_evidence') noEvidence.push(c.id);
    if (c.status === 'passed' || c.severity === 'informational') continue;
    const line = `${c.id}: ${c.description}${c.detail ? ` (${c.detail})` : ''}`;
    if (c.severity === 'blocking') blockers.push(line);
    else conditions.push(line);
  }
  const decision: Decision = blockers.length > 0 ? 'do_not_release' : conditions.length > 0 ? 'release_with_conditions' : 'release';
  return { system, decision, blockers, conditions, noEvidence, summary };
}

export function toMarkdown(o: Opinion): string {
  const label: Record<Decision, string> = { release: 'RELEASE', release_with_conditions: 'RELEASE WITH CONDITIONS', do_not_release: 'DO NOT RELEASE' };
  const l: string[] = [`# Opinion: ${o.system}`, '', `**Recommended decision:** ${label[o.decision]}`, '',
    `Checks: ${o.summary.passed} passed, ${o.summary.failed} failed, ${o.summary.no_evidence} without evidence.`, ''];
  if (o.blockers.length) l.push('## Blockers', ...o.blockers.map(x => `- ${x}`), '');
  if (o.conditions.length) l.push('## Conditions', ...o.conditions.map(x => `- ${x}`), '');
  if (o.noEvidence.length) l.push('## Without evidence', ...o.noEvidence.map(x => `- ${x}`), '');
  return l.join('\n');
}
