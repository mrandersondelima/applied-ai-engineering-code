// src/bff.ts (UI back end)
import express from 'express';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

const app = express();
app.use(express.json());
app.use(express.static('web'));

// In production the token would come from the authenticated user's session (SSO), never from a browser field.
const sessionToken = (_req: express.Request) => 'token-ana';

async function withMcp<T>(token: string, fn: (c: Client) => Promise<T>): Promise<T> {
  const transport = new StreamableHTTPClientTransport(new URL('http://127.0.0.1:3000/mcp'), {
    requestInit: { headers: { Authorization: `Bearer ${token}` } }
  });
  const client = new Client({ name: 'bff', version: '1.0.0' }, { versionNegotiation: { mode: 'auto' } });
  await client.connect(transport);
  try { return await fn(client); } finally { await client.close(); }
}

app.get('/api/tickets', async (req, res) => {
  const r: any = await withMcp(sessionToken(req), c => c.callTool({ name: 'list-tickets', arguments: {} }));
  res.json({ text: r.content?.[0]?.text ?? '', error: r.isError === true });
});

app.post('/api/tickets', async (req, res) => {
  const { title, description, priority } = req.body ?? {};
  const r: any = await withMcp(sessionToken(req), c => c.callTool({ name: 'open-ticket', arguments: { title, description, priority } }));
  res.status(r.isError ? 400 : 201).json({ text: r.content?.[0]?.text ?? '' });
});

app.listen(4000, () => console.error('UI at http://127.0.0.1:4000'));
