// src/operation/fallback.ts
import type { ChatModel } from '../lora/local-client.js';

export interface FallbackMetrics { total: number; primaryOk: number; fallbackUsed: number; totalFailures: number }

/** Tries the primary model; if it errors or the output fails validation, tries the secondary. If both fail, throws an error. */
export function withFallback(primary: ChatModel, secondary: ChatModel, validate: (output: string) => boolean): ChatModel & { metrics(): FallbackMetrics } {
  const m: FallbackMetrics = { total: 0, primaryOk: 0, fallbackUsed: 0, totalFailures: 0 };
  return {
    name: `${primary.name}>${secondary.name}`,
    metrics: () => ({ ...m }),
    async chat(msgs) {
      m.total++;
      try {
        const r = await primary.chat(msgs);
        if (validate(r.content)) { m.primaryOk++; return r; }
      } catch { /* falls to the secondary */ }
      m.fallbackUsed++;
      try {
        const r = await secondary.chat(msgs);
        if (validate(r.content)) return r;
      } catch { /* both failed */ }
      m.totalFailures++;
      throw new Error('Primary and secondary failed or returned invalid output');
    }
  };
}

export const validExtractionJson = (output: string): boolean => {
  try {
    const o = JSON.parse(output.trim()) as Record<string, unknown>;
    return typeof o.type === 'string' && typeof o.urgency === 'string' && (typeof o.order === 'string' || o.order === null);
  } catch { return false; }
};
