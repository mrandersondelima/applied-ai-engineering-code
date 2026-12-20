// src/operation/secrets.ts
/** A simple scan for common secrets. It does not replace dedicated tools, but it catches the basics before training. */
const PATTERNS: [string, RegExp][] = [
  ['sk- style key', /\bsk-[A-Za-z0-9_-]{20,}\b/],
  ['cloud access key (AKIA...)', /\bAKIA[0-9A-Z]{16}\b/],
  ['private key', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ['JWT token', /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/],
  ['password in an assignment', /\b(?:password|passwd|secret|token)\s*[:=]\s*\S{6,}/i]
];

export function scanSecrets(text: string): string[] {
  return PATTERNS.filter(([, re]) => re.test(text)).map(([name]) => name);
}

/** Returns the indexes of the examples (objects with `messages`) that contain secrets, for review or discarding. */
export function examplesWithSecrets(examples: { messages: { content: string }[] }[]): { index: number; findings: string[] }[] {
  return examples
    .map((e, index) => ({ index, findings: [...new Set(e.messages.flatMap(m => scanSecrets(m.content)))] }))
    .filter(x => x.findings.length > 0);
}
