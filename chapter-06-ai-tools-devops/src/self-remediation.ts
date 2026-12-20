// src/self-remediation.ts
export interface Playbook {
  id: string; alert: string; level: 1 | 2 | 3;
  scope: { environments: string[]; forbiddenNamespaces: string[] };
  limits: { maxPerHour: number; maxPerDay: number };
  preconditions: string[];
  mitigate(ctx: Context): Promise<{ undo?: () => Promise<void>; description: string }>;
  validate(ctx: Context): Promise<boolean>; validationWindowMin: number;
}
export interface Context { alert: { name: string; environment: string; namespace: string; pod?: string }; dryRun: boolean }

export interface Environment {
  now(): number; sleep(ms: number): Promise<void>;
  preconditionOk(name: string, ctx: Context): Promise<boolean>;
  history(playbookId: string, sinceMs: number): Promise<number>;     // recent executions
  audit(e: Record<string, unknown>): Promise<void>;
  escalate(reason: string, ctx: Context, details: unknown): Promise<void>;
  askApproval(pb: Playbook, ctx: Context): Promise<boolean>;
  offGlobally(): Promise<boolean>;                                    // "kill switch"
}

export async function handleAlert(pb: Playbook, ctx: Context, env: Environment): Promise<'resolved' | 'escalated' | 'ignored' | 'dry-run'> {
  const log = (event: string, extra: object = {}) => env.audit({ event, playbook: pb.id, alert: ctx.alert, when: new Date(env.now()).toISOString(), ...extra });

  if (await env.offGlobally()) { await log('off-globally'); await env.escalate('Auto-remediation switched off', ctx, {}); return 'escalated'; }
  if (!pb.scope.environments.includes(ctx.alert.environment) || pb.scope.forbiddenNamespaces.includes(ctx.alert.namespace)) { await log('out-of-scope'); await env.escalate('Outside the playbook scope', ctx, {}); return 'escalated'; }

  // rate limits: avoid remediation loops
  const hour = await env.history(pb.id, 3_600_000), day = await env.history(pb.id, 86_400_000);
  if (hour >= pb.limits.maxPerHour || day >= pb.limits.maxPerDay) { await log('limit-exceeded', { hour, day }); await env.escalate('Automatic execution limit reached: the problem persists or is recurring', ctx, { hour, day }); return 'escalated'; }

  for (const p of pb.preconditions) if (!(await env.preconditionOk(p, ctx))) { await log('precondition-failed', { precondition: p }); await env.escalate(`Precondition not met: ${p}`, ctx, {}); return 'escalated'; }

  if (pb.level === 3) { await log('diagnosis-only'); await env.escalate('Level 3 playbook: no automatic action', ctx, {}); return 'escalated'; }
  if (ctx.dryRun) { await log('dry-run'); return 'dry-run'; }
  if (pb.level === 2 && !(await env.askApproval(pb, ctx))) { await log('approval-denied-or-expired'); await env.escalate('No approval', ctx, {}); return 'escalated'; }

  const action = await pb.mitigate(ctx);
  await log('mitigation-executed', { description: action.description });

  const end = env.now() + pb.validationWindowMin * 60_000;
  while (env.now() < end) {                                         // validates during the window, with polling
    if (await pb.validate(ctx)) { await log('validated'); return 'resolved'; }
    await env.sleep(30_000);
  }
  if (action.undo) { await action.undo(); await log('undone'); }
  await log('validation-failed');
  await env.escalate('The mitigation did not resolve it within the window', ctx, { action: action.description });
  return 'escalated';
}
