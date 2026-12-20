import * as z from 'zod/v4';

server.registerPrompt(
  'summarize-ticket',
  {
    title: 'Summarize ticket',
    description: 'Summarizes a support ticket in 3 lines.',
    argsSchema: z.object({ text: z.string().describe('Ticket content') })
  },
  ({ text }) => ({
    messages: [{ role: 'user', content: { type: 'text', text: `Summarize in 3 lines:\n\n${text}` } }]
  })
);
