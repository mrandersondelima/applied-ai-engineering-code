// src/tools/data.ts
import * as z from 'zod/v4';
import type { Tool } from '../tools.js';
const BASE: Record<string, { sales2025: number; sales2026: number; region: string }> = {
  alpha: { sales2025: 120, sales2026: 150, region: 'Northeast' },
  beta: { sales2025: 200, sales2026: 180, region: 'Midwest' },
  gamma: { sales2025: 90, sales2026: 135, region: 'South' }
};
const Args = z.object({ product: z.string().min(2) });
export const productData: Tool<typeof Args> = {
  name: 'product-data',
  description: 'Sales (thousands of units) for 2025 and 2026 and the main region of a product (alpha, beta, or gamma).',
  args: Args,
  async run({ product }) {
    const d = BASE[product.toLowerCase()];
    if (!d) throw new Error(`Unknown product: ${product}. Options: ${Object.keys(BASE).join(', ')}`);
    return `${product}: 2025=${d.sales2025}, 2026=${d.sales2026}, region=${d.region}`;
  }
};

const GrowthArgs = z.object({ before: z.number(), after: z.number() });
export const growth: Tool<typeof GrowthArgs> = {
  name: 'calculate-growth',
  description: 'Percentage change between two values (after - before) / before.',
  args: GrowthArgs,
  async run({ before, after }) {
    if (before === 0) throw new Error('Initial value is zero: change is undefined');
    return `${(((after - before) / before) * 100).toFixed(1)}%`;
  }
};
