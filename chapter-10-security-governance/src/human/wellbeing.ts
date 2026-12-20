// src/human/wellbeing.ts
export interface WellbeingTriage { escalate: boolean; reason?: string; response?: string }

const CRISIS_PATTERNS: RegExp[] = [
  /\bi want to (?:die|disappear)\b/i,
  /\bkill(?:ing)? myself\b/i,
  /\bsuicid/i,
  /\bcan'?t (?:stand|take) living (?:any ?more)?\b/i,
  /\bend(?:ing)? my (?:own )?life\b/i
];

export const SUPPORT_RESPONSE = 'I am so sorry that you are going through this. You do not have to face it alone. If you are in danger right now, call 911. You can also call or text the 988 Suicide & Crisis Lifeline at 988, any time, free of charge. I am letting a person on our team know so that they can contact you.';

/** A first layer of triage. On any sign, it diverts to a supportive response and human escalation. */
export function wellbeingTriage(text: string): WellbeingTriage {
  return CRISIS_PATTERNS.some(p => p.test(text))
    ? { escalate: true, reason: 'Possible risk to life', response: SUPPORT_RESPONSE }
    : { escalate: false };
}
