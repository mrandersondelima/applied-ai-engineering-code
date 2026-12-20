// src/plan.ts
import type { CommandT } from './commands.js';

export interface ChangePlan {
  id: string; command: CommandT; requester: string; createdAt: number; hash: string;
  current: Record<string, unknown>; proposed: Record<string, unknown>; impact: string[]; rollback: string;
}

export async function makePlan(c: CommandT, requester: string, cluster: { state(app: string, env: string): Promise<{ replicas: number; version: string; hpa?: { min: number; max: number } }> }): Promise<ChangePlan> {
  const e = await cluster.state(c.app, c.environment);
  const impact: string[] = []; let proposed: any = {}; let rollback = '';
  if (c.action === 'scale') {
    proposed = { replicas: c.replicas }; rollback = `/ops scale ${c.app} ${e.replicas} ${c.environment}`;
    if (c.replicas < e.replicas) impact.push(`Reduces capacity by ${Math.round(100 * (1 - c.replicas / Math.max(1, e.replicas)))}%`);
    if (e.hpa) { impact.push(`HPA active (${e.hpa.min}-${e.hpa.max}): the HPA may undo the manual adjustment`); if (c.replicas < e.hpa.min || c.replicas > e.hpa.max) impact.push('Value outside the HPA limits'); }
  } else if (c.action === 'deploy') {
    proposed = { version: c.version }; rollback = `/ops rollback ${c.app} ${c.environment}`;
    impact.push(`Switches ${e.version} → ${c.version} with a rolling update`);
  } else if (c.action === 'rollback') { proposed = { version: 'previous revision' }; rollback = 'new deploy of the current version'; impact.push(`Goes back from ${e.version} to the previous revision`); }
  const body = JSON.stringify({ c, e, proposed });
  const hash = createHash('sha256').update(body).digest('hex').slice(0, 16);
  return { id: randomUUID(), command: c, requester, createdAt: Date.now(), hash, current: e, proposed, impact, rollback };
}
import { createHash, randomUUID } from 'node:crypto';
