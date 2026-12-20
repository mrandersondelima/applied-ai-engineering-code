// test/helpdesk.test.ts
import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { createServer } from '../src/server.js';

async function setup() {
  process.env.DEV_USER = 'ana';        // test identity (no real HTTP)
  const handler = createMcpHandler(createServer);
  const transport = new StreamableHTTPClientTransport(new URL('http://test.local/mcp'), {
    fetch: (url, init) => handler.fetch(new Request(url, init))
  });
  const client = new Client({ name: 'test', version: '1.0.0' }, { versionNegotiation: { mode: 'auto' } });
  await client.connect(transport);
  return { client, async close() { await client.close(); await handler.close(); } };
}

describe('helpdesk', () => {
  let h: Awaited<ReturnType<typeof setup>>;
  beforeEach(async () => { h = await setup(); });
  afterEach(async () => { await h.close(); });

  it('lists the expected tools', async () => {
    const { tools } = await h.client.listTools();
    assert.deepEqual(tools.map(t => t.name).sort(), ['list-tickets', 'open-ticket', 'resolve-ticket']);
  });

  it('ana sees only her own tickets', async () => {
    const r: any = await h.client.callTool({ name: 'list-tickets', arguments: {} });
    assert.match(r.content[0].text, /Printer/);
    assert.doesNotMatch(r.content[0].text, /VPN/);
  });

  it('does not resolve another user\'s ticket', async () => {
    const r: any = await h.client.callTool({ name: 'resolve-ticket', arguments: { id: 2 } });
    assert.equal(r.isError, true);
  });

  it('rejects a short title', async () => {
    const r: any = await h.client.callTool({ name: 'open-ticket', arguments: { title: 'a', description: 'bbbbbb' } });
    assert.equal(r.isError, true);
  });
});
