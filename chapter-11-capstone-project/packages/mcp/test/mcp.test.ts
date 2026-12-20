// packages/mcp/test/mcp.test.ts — real MCP server (official SDK) over HTTP, with per-tenant keys.
// Run: npx vitest run packages/mcp
import { describe, it, expect } from 'vitest';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { MemoryStore, FakeEmbedding, FakeModel } from '@livebase/core';
import { createMcpApp } from '../src/http.js';

const deps = { store: new MemoryStore(), embedder: new FakeEmbedding(), model: new FakeModel(() => '30 days [1]'), prices: { inputPerMillion: 0.5, outputPerMillion: 2 } };
const keys = { async resolve(k: string) { return k === 'lb_A' ? { tenantId: 'A' } : k === 'lb_B' ? { tenantId: 'B' } : undefined; } };

async function connect(url: string, key: string) {
  const c = new Client({ name: 'test', version: '1.0.0' });
  await c.connect(new StreamableHTTPClientTransport(new URL(url), { requestInit: { headers: { 'x-api-key': key } } }));
  return c;
}

describe('MCP over HTTP', () => {
  it('lists tools, isolates tenants and rejects an invalid key', async () => {
    const app = createMcpApp(deps, keys);
    await app.listen({ port: 0, host: '127.0.0.1' });
    const addr = app.server.address() as { port: number };
    const url = `http://127.0.0.1:${addr.port}/mcp`;
    try {
      const a = await connect(url, 'lb_A');
      const names = (await a.listTools()).tools.map(t => t.name).sort();
      expect(names).toEqual(['add_document', 'ask', 'list_documents', 'search_documents']);
      await a.callTool({ name: 'add_document', arguments: { title: 'Vacation', text: 'Employees get 30 days of vacation per year.' } });
      const foundA: any = await a.callTool({ name: 'search_documents', arguments: { query: 'vacation days' } });
      expect(JSON.parse(foundA.content[0].text).length).toBeGreaterThan(0);
      const b = await connect(url, 'lb_B');
      const foundB: any = await b.callTool({ name: 'search_documents', arguments: { query: 'vacation days' } });
      expect(JSON.parse(foundB.content[0].text)).toEqual([]);
      await expect(connect(url, 'wrong-key')).rejects.toThrow();
      await a.close(); await b.close();
    } finally { await app.close(); }
  }, 20000);
});
