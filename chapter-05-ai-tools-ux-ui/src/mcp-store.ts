// src/mcp-store.ts
import * as z from 'zod/v4';
import { McpServer } from '@modelcontextprotocol/server';      // package as in Chapter 3; check it in your version
import { Store } from './store.js';

const text = (o: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(o) }] });
const fail = (e: unknown) => ({ isError: true, content: [{ type: 'text' as const, text: (e as Error).message }] });

export function createStoreServer(store: Store, testUser = 'tester') {
  const s = new McpServer({ name: 'coffee-shop', version: '1.0.0' });

  s.registerTool('list_products', {
    description: 'Lists the store products with price and stock. Read-only.',
    inputSchema: { onlyAvailable: z.boolean().optional() }
  }, async ({ onlyAvailable }) => text(store.listProducts(onlyAvailable)));

  s.registerTool('add_to_cart', {
    description: 'Adds a quantity (1 to 20) of a product to the current user\'s cart.',
    inputSchema: { productId: z.string(), qty: z.number().int().min(1).max(20) }
  }, async ({ productId, qty }) => { try { return text(store.add(testUser, productId, qty)); } catch (e) { return fail(e); } });

  s.registerTool('view_cart', { description: 'Shows the cart and the total.', inputSchema: {} },
    async () => text(store.cart(testUser)));

  s.registerTool('checkout', {
    description: 'Completes the purchase of the cart. Action with a side effect: reduces stock.',
    inputSchema: {}
  }, async () => { try { return text(store.checkout(testUser)); } catch (e) { return fail(e); } });

  return s;
}
