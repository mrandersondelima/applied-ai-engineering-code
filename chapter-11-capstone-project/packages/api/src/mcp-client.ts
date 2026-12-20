// packages/api/src/mcp-client.ts
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

export async function listMcpTools(mcpUrl: string, tenantKey: string) {
  const client = new Client({ name: 'livebase-bff', version: '0.3.0' });
  const transport = new StreamableHTTPClientTransport(new URL(mcpUrl), {
    requestInit: { headers: { 'x-api-key': tenantKey } }
  });
  await client.connect(transport);
  try {
    const { tools } = await client.listTools();
    return tools.map(t => ({ name: t.name, description: t.description ?? '', readOnly: t.annotations?.readOnlyHint === true }));
  } finally {
    await client.close();
  }
}
