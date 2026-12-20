// src/tools/mcp.ts
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { Toolbox } from '../tools.js';
import * as z from 'zod/v4';

export async function addMcpTools(tb: Toolbox, url: string, token?: string) {
  const mcp = new Client({ name: 'agent', version: '1.0.0' }, { versionNegotiation: { mode: 'auto' } });
  await mcp.connect(new StreamableHTTPClientTransport(new URL(url), token ? { requestInit: { headers: { Authorization: `Bearer ${token}` } } } : undefined));
  const { tools } = await mcp.listTools();
  for (const t of tools) {
    tb.registerRaw({
      name: t.name, description: t.description ?? '', schema: t.inputSchema as Record<string, unknown>,
      run: async args => {
        const r: any = await mcp.callTool({ name: t.name, arguments: args });
        const text = (r.content ?? []).map((c: any) => c.type === 'text' ? c.text : '[non-text content]').join('\n');
        if (r.isError) throw new Error(text);
        return text;
      }
    });
  }
  return mcp;   // call mcp.close() at the end
}
