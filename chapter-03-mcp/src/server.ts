// src/server.ts
import { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { registerTickets } from './tools/tickets.js';

export function createServer(): McpServer {
  const server = new McpServer({ name: 'helpdesk', version: '1.0.0' });
  registerTickets(server);

  server.registerResource(
    'sla-policy',
    'helpdesk://policies/sla',
    { title: 'SLA Policy', description: 'Response times by priority', mimeType: 'text/markdown' },
    async uri => ({ contents: [{ uri: uri.href, text: '# SLA\n- high: 4h\n- medium: 1 business day\n- low: 3 business days' }] })
  );

  server.registerPrompt(
    'triage',
    {
      title: 'Problem triage',
      description: 'Helps describe an IT problem before opening a ticket.',
      argsSchema: z.object({ problem: z.string().describe('What is happening') })
    },
    ({ problem }) => ({
      messages: [{
        role: 'user',
        content: { type: 'text', text: `Ask up to 3 questions to understand this IT problem and suggest a priority according to the SLA:\n\n${problem}` }
      }]
    })
  );
  return server;
}
