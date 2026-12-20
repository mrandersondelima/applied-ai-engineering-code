// src/governance/classification.ts
export type RiskTier = 'prohibited' | 'high' | 'transparency' | 'minimal';
export type SensitiveDomain = 'credit' | 'employment' | 'education' | 'health' | 'public_safety' | 'essential_services' | 'justice';

export interface Traits {
  socialScoringOrManipulation: boolean;      // scores people by social behavior or manipulates in a harmful way
  domains: SensitiveDomain[];                // high-risk domains in which the system decides or influences decisions
  interactsWithPeople: boolean;              // chatbot, assistant
  generatesSyntheticContent: boolean;        // generated text, image, audio, or video
  usesSensitiveData: boolean;                // sensitive personal data (privacy law)
  humanInTheLoop: boolean;                   // a person reviews before the decision takes effect
}

export interface Classification { tier: RiskTier; reasons: string[]; attentionFactors: string[] }

export function classify(c: Traits): Classification {
  const reasons: string[] = [], attention: string[] = [];
  if (c.usesSensitiveData) attention.push('Uses sensitive personal data: a stricter legal basis and a data protection impact assessment');
  if (c.socialScoringOrManipulation) return { tier: 'prohibited', reasons: ['Social scoring or harmful manipulation practice'], attentionFactors: attention };
  if (c.domains.length > 0) {
    reasons.push(`High-risk domain: ${c.domains.join(', ')}`);
    if (!c.humanInTheLoop) attention.push('Decision without human review: the right to review and explanation must be guaranteed another way');
    return { tier: 'high', reasons, attentionFactors: attention };
  }
  if (c.interactsWithPeople) reasons.push('Interacts directly with people: disclose that it is AI');
  if (c.generatesSyntheticContent) reasons.push('Generates synthetic content: mark and label it');
  if (reasons.length > 0) return { tier: 'transparency', reasons, attentionFactors: attention };
  return { tier: 'minimal', reasons: ['No sensitive domain, no direct interaction, and no content generation'], attentionFactors: attention };
}

export const REQUIRED_ARTIFACTS: Record<RiskTier, string[]> = {
  prohibited: [],
  high: ['impact_assessment', 'model_card', 'bias_test', 'human_oversight_plan', 'security_report', 'monitoring_plan', 'privacy_legal_basis', 'incident_plan', 'committee_approval'],
  transparency: ['model_card', 'user_notice', 'security_report', 'monitoring_plan'],
  minimal: ['model_card']
};

/** The artifacts still missing for approval. For prohibited systems, there is never an approval. */
export function pendingArtifacts(tier: RiskTier, delivered: string[]): string[] | 'not_approvable' {
  if (tier === 'prohibited') return 'not_approvable';
  return REQUIRED_ARTIFACTS[tier].filter(a => !delivered.includes(a));
}
