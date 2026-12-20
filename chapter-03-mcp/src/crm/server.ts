// src/crm/server.ts
import { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { crmApi } from './crmApi.js';   // HTTP client for the CRM's official API

export function createCrmServer(): McpServer {
  const server = new McpServer({ name: 'crm', version: '1.2.0' });

  server.registerTool(
    'search-account',
    {
      description:
        'Searches for a customer account in the CRM by name or domain. Returns up to 5 results with ID, name, plan, and owner. ' +
        'Use before any other tool that requires the account ID.',
      inputSchema: z.object({
        query: z.string().min(2).describe('Company name or domain, e.g.: acme.com')
      }),
      outputSchema: z.object({
        accounts: z.array(z.object({ id: z.string(), name: z.string(), plan: z.string(), owner: z.string() }))
      })
    },
    async ({ query }, ctx) => {
      const user = ctx.http?.authInfo?.clientId ?? 'unknown';
      const accounts = await crmApi.searchAccounts(query, { limit: 5, requester: user });
      return {
        content: [{ type: 'text', text: accounts.map(c => `${c.id} | ${c.name} | ${c.plan}`).join('\n') || 'Nothing found.' }],
        structuredContent: { accounts }
      };
    }
  );

  server.registerTool(
    'add-note',
    {
      description: 'Adds a text note to the account (reversible write; the note can be deleted by a human).',
      inputSchema: z.object({ accountId: z.string(), note: z.string().min(3).max(2000) })
    },
    async ({ accountId, note }, ctx) => {
      const author = ctx.http?.authInfo?.clientId ?? 'unknown';
      const id = await crmApi.createNote(accountId, note, { author, origin: 'ai-assistant' });
      return { content: [{ type: 'text', text: `Note ${id} recorded.` }] };
    }
  );

  return server;
}
