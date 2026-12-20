// src/platform/observed-llm.ts
import type { LLM } from '../kit/llm.js';
import type { Metrics, Tracer } from './observability.js';

export interface ObsContext { traceId: string; parentId?: string; team: string; intent: string; promptVersion: string; tier: string }

export function withObservability(llm: LLM, m: Metrics, r: Tracer, ctx: () => ObsContext, log?: (fields: Record<string, unknown>) => void): LLM {
  return { name: `obs(${llm.name})`, async chat(msgs, op) {
    const c = ctx(); const lbl = { team: c.team, intent: c.intent, tier: c.tier };
    return r.span('llm.chat', { traceId: c.traceId, parentId: c.parentId }, async span => {
      try {
        const resp = await llm.chat(msgs, op);
        m.count('llm_calls_total', { ...lbl, status: 'ok' });
        m.count('llm_tokens_in_total', lbl, resp.tokensIn); m.count('llm_tokens_out_total', lbl, resp.tokensOut);
        m.observe('llm_cost_usd', resp.costUSD, lbl); m.observe('llm_latency_ms', resp.latencyMs, lbl);
        span.attributes = { ...span.attributes, model: resp.model, tokensIn: resp.tokensIn, tokensOut: resp.tokensOut, costUSD: resp.costUSD, promptVersion: c.promptVersion };
        log?.({ event: 'llm.call', traceId: c.traceId, model: resp.model, promptVersion: c.promptVersion, tokensIn: resp.tokensIn, tokensOut: resp.tokensOut, costUSD: resp.costUSD, latencyMs: resp.latencyMs, responseLength: resp.content.length });
        return resp;
      } catch (e) {
        m.count('llm_calls_total', { ...lbl, status: 'error' });
        log?.({ event: 'llm.error', traceId: c.traceId, type: e instanceof Error ? e.name : 'unknown' });
        throw e;
      }
    }, { team: c.team, intent: c.intent });
  } };
}
