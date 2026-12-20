// src/http.ts
import { createMcpExpressApp } from '@modelcontextprotocol/express';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';

function createServer(): McpServer {
  const server = new McpServer({ name: 'calc', version: '1.0.0' });
  server.registerTool(
    'add',
    { description: 'Adds two numbers', inputSchema: z.object({ a: z.number(), b: z.number() }) },
    async ({ a, b }) => ({ content: [{ type: 'text', text: String(a + b) }] })
  );
  return server;
}

const handler = createMcpHandler(createServer);   // factory called on every request
const app = createMcpExpressApp();                  // express + JSON + protection against DNS rebinding
const node = toNodeHandler(handler);

app.all('/mcp', (req, res) => void node(req, res, req.body)); // pass req.body to the adapter
app.listen(3000, () => console.error('MCP at http://127.0.0.1:3000/mcp'));
