// src/data/pii.ts
const digitsOnly = (s: string) => s.replace(/\D/g, '');

/** The SSN has no check digit; the structural rules reject the invalid ranges (area 000, 666, or 900-999; group 00; serial 0000). */
export function ssnValid(ssn: string): boolean {
  const d = digitsOnly(ssn);
  if (d.length !== 9) return false;
  const area = Number(d.slice(0, 3)), group = Number(d.slice(3, 5)), serial = Number(d.slice(5));
  if (area === 0 || area === 666 || area >= 900) return false;
  return group !== 0 && serial !== 0;
}

export function luhnValid(number: string): boolean {
  const d = digitsOnly(number);
  if (d.length < 13 || d.length > 19) return false;
  let sum = 0, double = false;
  for (let i = d.length - 1; i >= 0; i--) { let n = Number(d[i]); if (double) { n *= 2; if (n > 9) n -= 9; } sum += n; double = !double; }
  return sum % 10 === 0;
}

export interface PiiCount { ssn: number; card: number; email: number; phone: number }

export function maskPII(text: string): { text: string; count: PiiCount } {
  const c: PiiCount = { ssn: 0, card: 0, email: 0, phone: 0 };
  let t = text.replace(/\b\d{3}-\d{2}-\d{4}\b/g, m => (ssnValid(m) ? (c.ssn++, '<SSN>') : m));
  t = t.replace(/\b(?:\d[ -]?){13,19}\b/g, m => (luhnValid(m) ? (c.card++, '<CARD>') : m));
  t = t.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, () => (c.email++, '<EMAIL>'));
  t = t.replace(/(?<!\d)(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/g, () => (c.phone++, '<PHONE>'));
  return { text: t, count: c };
}
