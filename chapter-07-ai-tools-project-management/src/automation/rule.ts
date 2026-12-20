// src/automation/rule.ts
import * as z from 'zod/v4';

export const Condition = z.object({
  field: z.enum(['type', 'priority', 'status', 'labels', 'owner', 'points']),
  operator: z.enum(['equal', 'different', 'contains', 'greater', 'less']),
  value: z.union([z.string(), z.number()])
});

export const Action = z.discriminatedUnion('type', [
  z.object({ type: z.literal('notify'), channel: z.string().regex(/^#[a-z0-9_-]+$/), message: z.string().min(3).max(500) }),
  z.object({ type: z.literal('assign'), person: z.string().min(1) }),
  z.object({ type: z.literal('add-label'), label: z.string().min(1).max(40) }),
  z.object({ type: z.literal('comment'), text: z.string().min(3).max(500) })
  // Destructive actions (delete, bulk close) do NOT exist in the DSL: the model cannot ask for what does not exist
]);

export const Rule = z.object({
  name: z.string().min(3).max(80),
  trigger: z.enum(['ticket-created', 'ticket-updated', 'status-changed']),
  conditions: z.array(Condition).max(5),
  actions: z.array(Action).min(1).max(4)
});
export type RuleT = z.infer<typeof Rule>;
