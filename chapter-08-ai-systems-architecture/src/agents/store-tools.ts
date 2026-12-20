// src/agents/store-tools.ts
import * as z from 'zod/v4';
import { Toolbox } from './tools.js';

const ORDERS: Record<string, { customer: string; status: string; forecast: string; total: number }> = {
  'O-1001': { customer: 'ana', status: 'in transit', forecast: '2026-12-22', total: 249.9 },
  'O-1002': { customer: 'bruno', status: 'delivered', forecast: '2026-12-10', total: 89.0 }
};

export function storeToolbox() {
  return new Toolbox()
    .register({ name: 'lookup_order', description: 'Looks up the status of an order of the current customer by number (format O-1234).', effect: 'reading',
      schema: z.object({ number: z.string().regex(/^O-\d{4}$/) }),
      run: async ({ number }, ctx) => {
        const o = ORDERS[number]; if (!o || o.customer !== ctx.user) throw new Error('Order not found for this customer');      // does not reveal the existence of other people's orders
        return { number, status: o.status, forecast: o.forecast };
      } })
    .register({ name: 'open_ticket', description: 'Opens a ticket for the human support team.', effect: 'writing',
      schema: z.object({ subject: z.string().min(5).max(120), detail: z.string().min(5).max(1000) }),
      run: async (a, ctx) => ({ ticket: `TK-${Math.floor(Math.random() * 9000 + 1000)}`, subject: a.subject, customer: ctx.user }) });
}
