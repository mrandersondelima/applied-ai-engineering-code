// src/legacy/stock.ts (skeleton)
import * as z from 'zod/v4';
import { McpServer } from '@modelcontextprotocol/server';
import { erp } from './erpAdapter.js';        // wraps the SOAP service and returns JSON

export function registerStock(server: McpServer) {
  server.registerTool(
    'query-stock',
    {
      description: 'Looks up the balance and restock lead time of a SKU. Read-only. Data up to 5 minutes old.',
      inputSchema: z.object({ sku: z.string().regex(/^[A-Z0-9-]{4,20}$/) })
    },
    async ({ sku }) => {
      const r = await erp.balance(sku);               // with timeout and cache in the adapter
      if (!r) return { content: [{ type: 'text', text: `SKU ${sku} not found.` }], isError: true };
      return { content: [{ type: 'text', text: `SKU ${sku}: ${r.available} available; restock in ${r.daysRestock} days.` }] };
    }
  );
}
