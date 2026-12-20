// src/tools/tickets.ts
import { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { ticketService } from '../services/tickets.js';

function whoAmI(ctx: any): string | undefined {
  return ctx?.http?.authInfo?.clientId ?? (process.env.DEV_USER || undefined);
}
const fail = (text: string) => ({ content: [{ type: 'text' as const, text }], isError: true });

export function registerTickets(server: McpServer) {
  server.registerTool(
    'list-tickets',
    {
      description: 'Lists the authenticated user\'s tickets. Optional filter by status. Read-only.',
      inputSchema: z.object({ status: z.enum(['open', 'in_progress', 'resolved']).optional() })
    },
    async ({ status }, ctx) => {
      const me = whoAmI(ctx);
      if (!me) return fail('Not authenticated.');
      const list = ticketService.list(me, status);
      if (!list.length) return { content: [{ type: 'text', text: 'No tickets.' }] };
      return { content: [{ type: 'text', text: list.map(t => `#${t.id} [${t.status}] ${t.title} (${t.priority})`).join('\n') }] };
    }
  );

  server.registerTool(
    'open-ticket',
    {
      description: 'Opens a new ticket for the authenticated user. Use when the user asks for help with a problem. Do not open duplicates: list first.',
      inputSchema: z.object({
        title: z.string().min(5).max(120),
        description: z.string().min(5).max(2000),
        priority: z.enum(['low', 'medium', 'high']).default('medium')
      })
    },
    async (data, ctx) => {
      const me = whoAmI(ctx);
      if (!me) return fail('Not authenticated.');
      const t = ticketService.create(me, data);
      return { content: [{ type: 'text', text: `Ticket #${t.id} opened: ${t.title}` }], structuredContent: { id: t.id } };
    }
  );

  server.registerTool(
    'resolve-ticket',
    {
      description: 'Marks one of the user\'s tickets as resolved. Action that changes data: confirm with the user before using.',
      inputSchema: z.object({ id: z.number().int().positive() })
    },
    async ({ id }, ctx) => {
      const me = whoAmI(ctx);
      if (!me) return fail('Not authenticated.');
      const t = ticketService.resolve(me, id);
      return t ? { content: [{ type: 'text', text: `Ticket #${id} resolved.` }] } : fail(`Ticket #${id} not found.`);
    }
  );
}
