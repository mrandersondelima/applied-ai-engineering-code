// src/client.ts
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

const client = new Client({ name: 'my-client', version: '1.0.0' });
const transport = new StreamableHTTPClientTransport(new URL('http://127.0.0.1:3000/mcp'));
await client.connect(transport);

const { tools } = await client.listTools();           // all pages, aggregated
console.log(tools.map(t => t.name));

const r = await client.callTool({ name: 'add', arguments: { a: 2, b: 3 } });
if (r.isError) throw new Error(JSON.stringify(r.content));
console.log(r.content);                                // [{ type: 'text', text: '5' }]

await client.close();
