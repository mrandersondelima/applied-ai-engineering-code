export function numbersInvented(text: string, evidence: Record<string, number | string>) {
  const allowed = new Set(Object.values(evidence).map(String));
  return [...text.matchAll(/\d+(?:\.\d+)?/g)].map(m => m[0]).filter(n => !allowed.has(n));
}
