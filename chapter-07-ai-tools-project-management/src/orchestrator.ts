// src/orchestrator.ts
import type { AuditTrail } from './governance/audit.js';

export interface Command {
  name: string; description: string;
  externalEffect: boolean;                                  // creates tickets, sends messages, etc.
  run: (args: Record<string, string | boolean>, ctx: Context) => Promise<string>;
}
export interface Context { user: string; trail: AuditTrail; today: string; confirmed: boolean }

export async function run(cmds: Command[], name: string, args: Record<string, string | boolean>, ctx: Context): Promise<string> {
  const c = cmds.find(x => x.name === name);
  if (!c) return `Unknown command: ${name}\nAvailable: ${cmds.map(x => x.name).join(', ')}`;
  if (c.externalEffect && !ctx.confirmed) {
    ctx.trail.record({ at: new Date().toISOString(), actor: { type: 'system', id: 'orchestrator', triggeredBy: ctx.user }, action: name, target: 'n/a', result: 'denied', reason: 'confirmation missing' });
    return `"${name}" has an external effect. Review the preview and run again with --confirm.`;
  }
  try {
    const output = await c.run(args, ctx);
    ctx.trail.record({ at: new Date().toISOString(), actor: { type: 'system', id: 'orchestrator', triggeredBy: ctx.user }, action: name, target: String(args.target ?? 'n/a'), result: 'ok', approvedBy: c.externalEffect ? ctx.user : undefined });
    return output;
  } catch (e) {
    ctx.trail.record({ at: new Date().toISOString(), actor: { type: 'system', id: 'orchestrator', triggeredBy: ctx.user }, action: name, target: String(args.target ?? 'n/a'), result: 'error', reason: (e as Error).message.slice(0, 200) });
    return `Error in "${name}": ${(e as Error).message}`;
  }
}
