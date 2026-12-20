// packages/mcp/src/http.ts  (serving over Streamable HTTP with Fastify)
import { createMcpFastifyApp } from '@modelcontextprotocol/fastify';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { createMcpHandler } from '@modelcontextprotocol/server';
import type { ToolDeps } from '@livebase/core';
import { createMcpServer } from './server.js';

// the key contract is the same as the API's (ApiKeys, packages/api/src/security.ts); only the shape is needed here
export interface ApiKeys { resolve(key: string): Promise<{ tenantId: string } | undefined> }

export function createMcpApp(deps: ToolDeps, keys: ApiKeys) {
  const mcp = toNodeHandler(createMcpHandler(() => createMcpServer(deps))); // a new server on every request
  const app = createMcpFastifyApp(); // protects against DNS rebinding by default
  app.all('/mcp', async (request, reply) => {
    const key = String(request.headers['x-api-key'] ?? '');
    const r = await keys.resolve(key);
    if (!r) return reply.status(401).send({ type: 'not_authenticated', title: 'Invalid key' });
    // The adapter passes the Node request's `auth` on as ctx.http.authInfo
    const raw = Object.assign(request.raw, { auth: { token: 'redacted', clientId: r.tenantId, scopes: ['livebase'], extra: { tenantId: r.tenantId } } });
    return mcp(raw, reply.raw, request.body);
  });
  return app;
}
