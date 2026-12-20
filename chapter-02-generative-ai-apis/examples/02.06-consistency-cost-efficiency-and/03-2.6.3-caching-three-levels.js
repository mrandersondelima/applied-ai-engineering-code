import crypto from 'node:crypto';
const cache = new Map();                          // in production: Redis, with a TTL

const key = args => crypto.createHash('sha256').update(JSON.stringify(args)).digest('hex');

async function generateWithCache(provider, args) {
  const k = key({ provider, ...args });
  if (cache.has(k)) return { ...cache.get(k), fromCache: true };
  const r = await generate(provider, args);
  cache.set(k, r);
  return r;
}
