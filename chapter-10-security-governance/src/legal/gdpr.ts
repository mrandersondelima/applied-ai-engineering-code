// src/legal/gdpr.ts
export type LegalBasis =
  | 'consent' | 'contract' | 'legal_obligation' | 'vital_interests'
  | 'public_task' | 'legitimate_interests';

export interface Processing {
  name: string;
  purpose: string;
  legalBasis?: LegalBasis;
  dataCategories: string[];
  sensitive: boolean;
  involvesChildren: boolean;
  automatedDecision: boolean;
  internationalTransfer: boolean;
  transferMechanism?: string;
  retentionDays?: number;
  hasDPIA: boolean;
  legitimateInterestTestDone?: boolean;
  reviewChannel?: boolean;
}

/** A list of gaps to take to legal counsel and the DPO. NOT legal advice. */
export function gdprGaps(t: Processing): string[] {
  const g: string[] = [];
  if (!t.purpose.trim()) g.push('Purpose not stated');
  if (!t.legalBasis) g.push('Legal basis not defined');
  if (t.legalBasis === 'legitimate_interests' && !t.legitimateInterestTestDone) g.push('Legitimate interests without a documented balancing test');
  if (t.sensitive && t.legalBasis === 'legitimate_interests') g.push('Special-category data needs an Art. 9 condition; legitimate interests alone is not enough');
  if (t.involvesChildren && t.legalBasis === 'consent') g.push('Children: check parental authorization (Art. 8 GDPR; COPPA under 13)');
  if (t.involvesChildren && t.legalBasis !== 'consent') g.push('Children: document the best interests and the applicable basis (Art. 8)');
  if (t.retentionDays === undefined) g.push('Retention period not defined');
  if (t.automatedDecision && !t.reviewChannel) g.push('Automated decision without a review channel (Art. 22)');
  if (t.internationalTransfer && !t.transferMechanism) g.push('International transfer without a defined mechanism (Chapter V, Arts. 44-49)');
  if ((t.sensitive || t.automatedDecision || t.involvesChildren) && !t.hasDPIA) g.push('High-risk processing without a DPIA (Art. 35)');
  return g;
}
