// src/security/pseudonymization.ts
export interface Mapping { [token: string]: string }

const PATTERNS: { type: string; re: RegExp }[] = [
  { type: 'SSN', re: /\b\d{3}-\d{2}-\d{4}\b/g },
  { type: 'EMAIL', re: /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g },
  { type: 'PHONE', re: /\(?\b\d{3}\)?[-.\s]\d{3}[-.]\d{4}\b/g }
];

/** Swaps personal data for reversible tokens. The map NEVER goes to the model. */
export function pseudonymize(text: string): { text: string; map: Mapping } {
  const map: Mapping = {};
  let n = 0;
  let output = text;
  for (const { type, re } of PATTERNS) {
    output = output.replace(re, value => {
      const existing = Object.entries(map).find(([, v]) => v === value);
      if (existing) return existing[0];
      const token = `[${type}_${++n}]`;
      map[token] = value;
      return token;
    });
  }
  return { text: output, map };
}

export function restore(text: string, map: Mapping): string {
  return Object.entries(map).reduce((t, [token, value]) => t.split(token).join(value), text);
}

/** A simple leak detector on the output: did any known sensitive value appear? */
export function leaked(output: string, map: Mapping): boolean {
  return Object.values(map).some(v => output.includes(v));
}
// pseudonymize('My SSN is 123-45-6789 and my email is ana@x.com')
//  → text: 'My SSN is [SSN_1] and my email is [EMAIL_2]'
