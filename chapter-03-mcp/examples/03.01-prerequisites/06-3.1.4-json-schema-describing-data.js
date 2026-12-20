import * as z from 'zod/v4';

const input = z.object({
  email: z.string().describe('Customer email'),
  limit: z.number().int().min(1).max(50).optional()
});

input.parse({ email: 'a@b.com' });        // ok
input.safeParse({ limit: 3 }).success;   // false: email is missing
