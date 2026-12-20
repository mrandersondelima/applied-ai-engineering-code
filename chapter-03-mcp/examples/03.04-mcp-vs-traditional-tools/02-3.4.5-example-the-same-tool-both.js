import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

const client = new Client({ name: 'my-agent', version: '1.0.0' });
await client.connect(new StreamableHTTPClientTransport(new URL('http://localhost:3000/mcp')));

const { tools } = await client.listTools();
// convert to the current provider's format (an adapter of a few lines):
const forProvider = tools.map(t => ({
  name: t.name,
  description: t.description,
  input_schema: t.inputSchema   // the field name changes depending on the provider
}));

// when the model asks for the tool:
const result = await client.callTool({ name: 'lookup-zip', arguments: { zip: '90210' } });
console.log(result.isError ? 'failed' : result.content);
