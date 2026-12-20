// src/data/cleaning.ts
export function normalizeText(t: string): string {
  return t.normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')          // invisible characters
    .replace(/<[^>]+>/g, ' ')                       // leftover HTML
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Removes quoted lines ("> ...") and everything from a typical signature onward. */
export function removeQuoteAndSignature(t: string): string {
  const out: string[] = [];
  for (const line of t.split('\n')) {
    if (/^\s*>/.test(line)) continue;
    if (/^(--\s*$|sent from my|best regards|regards,?\s*$|thanks,?\s*$)/i.test(line.trim())) break;
    out.push(line);
  }
  return out.join('\n').trim();
}

export const estimateTokens = (t: string) => Math.ceil(t.length / 4);       // approximation for English; use the provider's tokenizer for exact values

export function withinSize(t: string, min: number, max: number): boolean {
  const n = estimateTokens(t);
  return n >= min && n <= max;
}
