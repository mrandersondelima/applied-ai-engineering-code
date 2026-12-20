// src/integrations/signature.ts
import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifySlackSignature(secret: string, rawBody: string, signature: string | undefined, timestamp: string | undefined, nowSec = Math.floor(Date.now() / 1000), toleranceSec = 300): boolean {
  if (!signature || !timestamp) return false;
  const ts = Number(timestamp); if (!Number.isFinite(ts) || Math.abs(nowSec - ts) > toleranceSec) return false;       // too old or too far in the future
  const expected = 'v0=' + createHmac('sha256', secret).update(`v0:${timestamp}:${rawBody}`).digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
