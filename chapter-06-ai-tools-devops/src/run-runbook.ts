// src/run-runbook.ts
export interface Step { id: string; description: string; type: 'read' | 'write'; command?: string[]; action?: unknown; condition?: string }
export interface Execution { step: string; result: 'ok' | 'failed' | 'awaiting-approval' | 'skipped'; output?: string }

const READ_COMMANDS = new Set(['kubectl get', 'kubectl logs', 'kubectl describe', 'kubectl top']);   // allowlist

export async function runRunbook(
  steps: Step[],
  io: { exec(cmd: string[]): Promise<string>; askApproval(p: Step, context: Execution[]): Promise<string>; conditionOk(c: string, ctx: Execution[]): Promise<boolean> },
  limit = 20
): Promise<Execution[]> {
  const log: Execution[] = [];
  for (const p of steps.slice(0, limit)) {
    if (p.condition && !(await io.conditionOk(p.condition, log))) { log.push({ step: p.id, result: 'skipped' }); continue; }
    if (p.type === 'write') { log.push({ step: p.id, result: 'awaiting-approval', output: await io.askApproval(p, log) }); continue; }   // never executes a write on its own
    const prefix = (p.command ?? []).slice(0, 2).join(' ');
    if (!READ_COMMANDS.has(prefix)) { log.push({ step: p.id, result: 'failed', output: `Command outside the allowlist: ${prefix}` }); break; }
    try { log.push({ step: p.id, result: 'ok', output: (await io.exec(p.command!)).slice(0, 4000) }); }
    catch (e) { log.push({ step: p.id, result: 'failed', output: (e as Error).message }); break; }
  }
  return log;
}
