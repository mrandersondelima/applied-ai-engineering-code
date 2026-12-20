// src/data/schema.ts
import * as z from 'zod/v4';

export const Message = z.object({ role: z.enum(['system', 'user', 'assistant']), content: z.string().min(1) });
export const ChatExample = z.object({ messages: z.array(Message).min(2) }).superRefine((v, ctx) => {
  const last = v.messages[v.messages.length - 1];
  if (last.role !== 'assistant') ctx.addIssue({ code: 'custom', message: 'The last message must be from the assistant (the answer to learn)' });
  if (!v.messages.some(m => m.role === 'user')) ctx.addIssue({ code: 'custom', message: 'A user message is missing' });
});
export type ChatExample = z.infer<typeof ChatExample>;
