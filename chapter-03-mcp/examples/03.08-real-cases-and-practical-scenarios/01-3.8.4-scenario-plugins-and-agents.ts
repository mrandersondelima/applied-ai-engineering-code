import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { llm } from './llm.js';   // returns { type: 'text', text } or { type: 'tool', name, arguments }

const mcp = new Client({ name: 'agent', version: '1.0.0' });
await mcp.connect(new StreamableHTTPClientTransport(new URL(process.env.MCP_URL!)));
const { tools } = await mcp.listTools();

const history: any[] = [{ role: 'user', content: 'How much does the account acme.com owe today?' }];
for (let step = 0; step < 6; step++) {                // step limit: avoids an infinite loop
  const r = await llm.decide(history, tools);
  if (r.type === 'text') { console.log(r.text); break; }
  const output = await mcp.callTool({ name: r.name, arguments: r.arguments });
  history.push({ role: 'tool', name: r.name, content: JSON.stringify(output.content), error: output.isError === true });
}
await mcp.close();
