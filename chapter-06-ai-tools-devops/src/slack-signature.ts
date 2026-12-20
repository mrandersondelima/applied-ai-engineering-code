// src/slack-signature.ts
import { createHmac, timingSafeEqual } from 'node:crypto';

export function validSignature(secret: string, rawBody: string, timestamp: string, signature: string, now = Date.now()): boolean {
  const t = Number(timestamp);
  if (!Number.isFinite(t) || Math.abs(now / 1000 - t) > 60 * 5) return false;       // 5-minute window
  const expected = 'v0=' + createHmac('sha256', secret).update(`v0:${timestamp}:${rawBody}`).digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);                              // constant-time comparison
}
