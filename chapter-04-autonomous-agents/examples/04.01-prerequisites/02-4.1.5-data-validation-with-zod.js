import * as z from 'zod/v4';
const Args = z.object({ city: z.string().min(2) });
const r = Args.safeParse(call.args);
if (!r.success) return `Invalid arguments: ${r.error.message}`;   // return it to the model so it can fix it
