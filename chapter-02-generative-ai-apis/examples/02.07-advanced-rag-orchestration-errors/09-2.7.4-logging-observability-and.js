import pino from 'pino';                       // npm i pino
import { randomUUID } from 'node:crypto';

const log = pino({ level: 'info', redact: ['req.headers.authorization'] });

export async function generateWithLog(provider, args, ctx = {}) {
  const id = ctx.requestId ?? randomUUID();
  const t0 = performance.now();
  try {
    const r = await generate(provider, args);
    log.info({
      event: 'llm.ok', id, provider, model: args.model, promptVersion: ctx.promptVersion,
      tokens: r.usage, cost: computeCost(args.model, r.usage),
      ms: Math.round(performance.now() - t0),
    });
    return r;
  } catch (e) {
    log.error({ event: 'llm.error', id, provider, model: args.model, status: e.status, msg: e.message,
                ms: Math.round(performance.now() - t0) });
    throw e;
  }
}
