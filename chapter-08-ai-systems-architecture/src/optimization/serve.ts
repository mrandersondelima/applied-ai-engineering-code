// src/optimization/serve.ts
import type { SemanticCache } from './semantic-cache.js';
import { withSemanticCache } from './semantic-cache.js';
import type { Intent, Route } from './intent.js';

export interface Deps {
  classify: (text: string) => Promise<Route>;
  cache: SemanticCache; kbVersion: string;
  handlers: Record<Intent, (text: string) => Promise<string>>;
}
/** Only intents that do not depend on user data may use the semantic cache. */
const CACHEABLE: Intent[] = ['greeting', 'policy'];

export async function serve(d: Deps, ctx: { scope: string }, text: string) {
  const route = await d.classify(text);
  const r = await withSemanticCache(d.cache, { scope: ctx.scope, kbVersion: d.kbVersion, cacheable: CACHEABLE.includes(route.intent) }, text, () => d.handlers[route.intent](text));
  return { ...r, intent: route.intent, routeSource: route.source };
}
