// src/commands.ts
import * as z from 'zod/v4';

const Environment = z.enum(['dev', 'staging', 'prod']);
const Name = z.string().regex(/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/);

export const Command = z.discriminatedUnion('action', [
  z.object({ action: z.literal('deploy'),      app: Name, version: z.string().regex(/^[\w.-]{1,64}$/), environment: Environment }),
  z.object({ action: z.literal('scale'),       app: Name, replicas: z.number().int().min(0).max(50), environment: Environment }),
  z.object({ action: z.literal('rollback'),    app: Name, environment: Environment }),
  z.object({ action: z.literal('investigate'), app: Name, environment: Environment, question: z.string().max(500) })
]);
export type CommandT = z.infer<typeof Command>;

/** Literal command: /ops scale api 5 staging */
export function parseLiteral(text: string): CommandT {
  const [action, ...r] = text.trim().split(/\s+/);
  const raw =
    action === 'deploy'   ? { action, app: r[0], version: r[1], environment: r[2] } :
    action === 'scale'    ? { action, app: r[0], replicas: Number(r[1]), environment: r[2] } :
    action === 'rollback' ? { action, app: r[0], environment: r[1] } :
    action === 'investigate' ? { action, app: r[0], environment: r[1], question: r.slice(2).join(' ') } : null;
  return Command.parse(raw);
}
