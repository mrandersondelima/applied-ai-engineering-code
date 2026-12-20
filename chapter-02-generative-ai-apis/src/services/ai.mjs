// src/services/ai.mjs
import { z } from 'zod';
import { analyzeTicket } from '../llm/prompts/analyze-ticket.v1.mjs';

const Result = z.object({
  category: z.enum(['billing', 'technical', 'question', 'cancellation', 'other']),
  urgency: z.number().int().min(1).max(5),
  sentiment: z.enum(['positive', 'neutral', 'negative']),
  suggested_reply: z.string().min(1).max(1200),
});

export function createAiService({ llm, tickets }) {
  return {
    async analyze(ticketId, user) {
      const ticket = await tickets.findById(ticketId);
      if (!ticket) throw Object.assign(new Error('ticket not found'), { status: 404 });
      if (ticket.ownerId !== user.sub && user.role !== 'agent')
        throw Object.assign(new Error('forbidden'), { status: 403 });   // AUTHORIZATION before the LLM

      const raw = await llm.json({
        userId: user.sub,
        system: analyzeTicket.system,
        user: analyzeTicket.user({ subject: ticket.subject, body: ticket.body.slice(0, 6000) }),
        schema: analyzeTicket.schema, schemaName: analyzeTicket.schemaName,
      });

      const r = Result.parse(raw);               // our own validation, on top of the provider's schema
      // business rule in CODE, not in the prompt:
      if (r.category === 'cancellation' && r.sentiment === 'negative') r.urgency = Math.max(r.urgency, 4);

      return { ...r, meta: { prompt: `${analyzeTicket.id}@v${analyzeTicket.version}` } };
    },
  };
}
