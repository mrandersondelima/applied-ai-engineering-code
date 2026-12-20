import { z } from 'zod';
const Order = z.object({
  items: z.array(z.object({ product: z.string().min(1), quantity: z.number().int().positive() })),
});
const parsed = Order.safeParse(JSON.parse(text));
if (!parsed.success) { /* retry with the error as feedback, or fail in a controlled way */ }
