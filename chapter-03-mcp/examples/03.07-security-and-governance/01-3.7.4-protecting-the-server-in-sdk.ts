import { createMcpExpressApp, requireBearerAuth } from '@modelcontextprotocol/express';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { createMcpHandler, OAuthError, OAuthErrorCode } from '@modelcontextprotocol/server';
// getOAuthProtectedResourceMetadataUrl and mcpAuthMetadataRouter: see the SDK's serving/authorization page

const mcpServerUrl = new URL('https://mcp.yourcompany.com/mcp');

async function verifyAccessToken(token: string) {
  // 1) validate the signature/introspection with your identity provider
  // 2) reject expired tokens or the wrong audience:
  //    throw new OAuthError(OAuthErrorCode.InvalidToken, 'invalid token');
  return {
    token,
    clientId: 'user-or-client-id',
    scopes: ['mcp', 'crm:read'],
    expiresAt: Math.floor(Date.now() / 1000) + 3600,  // always set it; without it the server returns 401
    resource: mcpServerUrl                             // comes from the aud claim or from introspection
  };
}

const auth = requireBearerAuth({
  verifier: { verifyAccessToken },
  requiredScopes: ['mcp'],
  resourceMetadataUrl: getOAuthProtectedResourceMetadataUrl(mcpServerUrl),
  expectedResource: mcpServerUrl     // only accepts tokens issued for THIS server
});

const app = createMcpExpressApp({ host: '0.0.0.0', allowedHosts: ['mcp.yourcompany.com'] });
const node = toNodeHandler(createMcpHandler(createCrmServer));
app.all('/mcp', auth, (req, res) => void node(req, res, req.body));
