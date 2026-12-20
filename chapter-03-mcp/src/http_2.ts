// src/http.ts
import { createMcpExpressApp, requireBearerAuth } from '@modelcontextprotocol/express';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { createMcpHandler, OAuthError, OAuthErrorCode } from '@modelcontextprotocol/server';
import type { Request, Response, NextFunction } from 'express';
import { createServer } from './server.js';

const MCP_URL = new URL(process.env.MCP_PUBLIC_URL ?? 'http://127.0.0.1:3000/mcp');

// FOR STUDY ONLY: test tokens. In production: validate JWT/introspection.
const testTokens: Record<string, { user: string; scopes: string[] }> = {
  'token-ana': { user: 'ana', scopes: ['mcp'] },
  'token-bruno': { user: 'bruno', scopes: ['mcp'] }
};

async function verifyAccessToken(token: string) {
  const t = testTokens[token];
  if (!t) throw new OAuthError(OAuthErrorCode.InvalidToken, 'invalid token');
  return { token, clientId: t.user, scopes: t.scopes, expiresAt: Math.floor(Date.now() / 1000) + 3600, resource: MCP_URL };
}

const auth = requireBearerAuth({
  verifier: { verifyAccessToken },
  requiredScopes: ['mcp'],
  expectedResource: MCP_URL
  // in production, add resourceMetadataUrl and publish the metadata (see section 3.7)
});

const windows = new Map<string, { start: number; count: number }>();
function rateLimit(maxPerMin: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const who = (req as any).auth?.clientId ?? req.ip ?? 'anon';
    const now = Date.now();
    const w = windows.get(who);
    if (!w || now - w.start > 60_000) { windows.set(who, { start: now, count: 1 }); return next(); }
    if (++w.count > maxPerMin) { res.set('Retry-After', '30'); return res.status(429).json({ error: 'Too many requests' }); }
    next();
  };
}

const app = createMcpExpressApp();
const node = toNodeHandler(createMcpHandler(createServer));
app.all('/mcp', auth, rateLimit(60), (req, res) => void node(req, res, req.body));
app.listen(3000, () => console.error(`helpdesk MCP at ${MCP_URL}`));
