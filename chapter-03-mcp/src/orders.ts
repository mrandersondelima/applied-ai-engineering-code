// src/orders.ts (example with SQLite via node:sqlite, available in Node 22+)
import { DatabaseSync } from 'node:sqlite';
import { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';

const db = new DatabaseSync('store.db', { readOnly: true }); // read-only connection

export function registerOrders(server: McpServer) {
  const query = db.prepare(
    `SELECT id, status, total_cents, created_at
       FROM orders WHERE customer_id = ? ORDER BY created_at DESC LIMIT ?`
  );

  server.registerTool(
    'list-customer-orders',
    {
      description: 'Lists the most recent orders of a customer (read-only).',
      inputSchema: z.object({
        customerId: z.number().int().positive(),
        limit: z.number().int().min(1).max(20).default(5)
      })
    },
    async ({ customerId, limit }) => {
      const rows = query.all(customerId, limit) as any[];
      if (rows.length === 0) {
        return { content: [{ type: 'text', text: 'No orders found.' }] };
      }
      const text = rows
        .map(o => `#${o.id} ${o.status} $${(o.total_cents / 100).toFixed(2)} (${o.created_at})`)
        .join('\n');
      return { content: [{ type: 'text', text }] };
    }
  );
}
