// test/calc.test.ts
import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';

function createServer() {
  const server = new McpServer({ name: 'calc', version: '1.0.0' });
  server.registerTool(
    'add',
    {
      description: 'Adds two numbers',
      inputSchema: z.object({ a: z.number(), b: z.number() }),
      outputSchema: z.object({ sum: z.number() })
    },
    async ({ a, b }) => ({ content: [{ type: 'text', text: String(a + b) }], structuredContent: { sum: a + b } })
  );
  return server;
}

async function build() {
  const handler = createMcpHandler(createServer);
  const transport = new StreamableHTTPClientTransport(new URL('http://test.local/mcp'), {
    fetch: (url, init) => handler.fetch(new Request(url, init))
  });
  const client = new Client({ name: 'test', version: '1.0.0' }, { versionNegotiation: { mode: 'auto' } });
  await client.connect(transport);
  return { client, async close() { await client.close(); await handler.close(); } };
}

describe('calc server', () => {
  let h: Awaited<ReturnType<typeof build>>;
  beforeEach(async () => { h = await build(); });
  afterEach(async () => { await h.close(); });

  it('sum', async () => {
    const r = await h.client.callTool({ name: 'add', arguments: { a: 2, b: 3 } });
    assert.deepStrictEqual(r.structuredContent, { sum: 5 });
  });

  it('rejects invalid input with isError', async () => {
    const r = await h.client.callTool({ name: 'add', arguments: { a: 'two', b: 3 } });
    assert.equal(r.isError, true);
  });
});
