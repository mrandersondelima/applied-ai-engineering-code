// src/policy.ts
import type { CommandT } from './commands.js';
export type Role = 'viewer' | 'dev' | 'sre';

const PERMISSIONS: Record<Role, Record<string, CommandT['action'][]>> = {
  viewer: { dev: ['investigate'], staging: ['investigate'], prod: ['investigate'] },
  dev:    { dev: ['deploy', 'scale', 'rollback', 'investigate'], staging: ['deploy', 'scale', 'rollback', 'investigate'], prod: ['investigate'] },
  sre:    { dev: ['deploy', 'scale', 'rollback', 'investigate'], staging: ['deploy', 'scale', 'rollback', 'investigate'], prod: ['deploy', 'scale', 'rollback', 'investigate'] }
};

export type Decision =
  | { type: 'denied'; reason: string }
  | { type: 'direct' }                                            // read-only: runs without approval
  | { type: 'approval'; approvers: Role[]; expiresInMin: number };

export function decide(role: Role, c: CommandT, now = new Date()): Decision {
  if (!PERMISSIONS[role]?.[c.environment]?.includes(c.action)) return { type: 'denied', reason: `Role ${role} cannot ${c.action} in ${c.environment}` };
  if (c.action === 'investigate') return { type: 'direct' };
  if (c.environment === 'prod') {
    const h = now.getUTCHours();                                // example: freeze outside business hours
    if (h < 11 || h >= 21) return { type: 'denied', reason: 'Production change window closed (outside business hours)' };
    if (c.action === 'scale' && c.replicas === 0) return { type: 'denied', reason: 'Scaling to zero replicas in production requires a maintenance procedure' };
    return { type: 'approval', approvers: ['sre'], expiresInMin: 15 };
  }
  return c.environment === 'staging' ? { type: 'approval', approvers: ['dev', 'sre'], expiresInMin: 30 } : { type: 'direct' };
}
