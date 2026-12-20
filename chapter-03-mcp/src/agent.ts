// src/agent.ts
import Anthropic from '@anthropic-ai/sdk';          // npm install @anthropic-ai/sdk
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

const MODEL = process.env.MODEL ?? 'claude-sonnet-5-5';   // confirm the current name in the documentation
const anthropic = new Anthropic();                  // reads ANTHROPIC_API_KEY from the environment

export async function ask(question: string, mcpToken: string): Promise<string> {
  const mcp = new Client({ name: 'agent', version: '1.0.0' }, { versionNegotiation: { mode: 'auto' } });
  await mcp.connect(new StreamableHTTPClientTransport(new URL('http://127.0.0.1:3000/mcp'), {
    requestInit: { headers: { Authorization: `Bearer ${mcpToken}` } }
  }));
  try {
    const { tools } = await mcp.listTools();
    const llmTools = tools.map(t => ({ name: t.name, description: t.description ?? '', input_schema: t.inputSchema as any }));

    const msgs: any[] = [{ role: 'user', content: question }];
    for (let step = 0; step < 6; step++) {
      const r = await anthropic.messages.create({ model: MODEL, max_tokens: 1024, tools: llmTools, messages: msgs });
      msgs.push({ role: 'assistant', content: r.content });
      const uses = r.content.filter((b: any) => b.type === 'tool_use');
      if (uses.length === 0) return r.content.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('\n');

      const results = [];
      for (const u of uses as any[]) {
        const output: any = await mcp.callTool({ name: u.name, arguments: u.input });
        results.push({ type: 'tool_result', tool_use_id: u.id, is_error: output.isError === true,
          content: output.content.map((c: any) => c.type === 'text' ? c.text : '[non-text content]').join('\n') });
      }
      msgs.push({ role: 'user', content: results });
    }
    return 'Step limit reached.';
  } finally { await mcp.close(); }
}

// usage: console.log(await ask('Open a high-priority ticket: my email will not sync', 'token-ana'));
