// src/index.ts
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import * as z from 'zod/v4';

function createServer(): McpServer {
  const server = new McpServer({ name: 'calc', version: '1.0.0' });

  server.registerTool(
    'add',
    {
      description: 'Adds two numbers and returns the result.',
      inputSchema: z.object({ a: z.number(), b: z.number() }),
      outputSchema: z.object({ sum: z.number() })
    },
    async ({ a, b }) => ({
      content: [{ type: 'text', text: String(a + b) }],
      structuredContent: { sum: a + b }
    })
  );

  return server;
}

void serveStdio(createServer);
console.error('calc MCP server on stdio'); // logs always go to stderr
