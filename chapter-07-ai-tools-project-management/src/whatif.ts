// src/whatif.ts
import { criticalPath, type Activity } from './schedule.js';

export type Change =
  | { type: 'delay'; id: string; days: number }
  | { type: 'duration'; id: string; newDuration: number }
  | { type: 'remove-dependency'; id: string; from: string }
  | { type: 'new-activity'; activity: Activity };

export function applyChanges(base: Activity[], m: Change[]): Activity[] {
  let plan = base.map(a => ({ ...a, depends: [...a.depends] }));
  for (const x of m) {
    if (x.type === 'delay') plan = plan.map(a => a.id === x.id ? { ...a, duration: a.duration + x.days } : a);
    if (x.type === 'duration') plan = plan.map(a => a.id === x.id ? { ...a, duration: x.newDuration } : a);
    if (x.type === 'remove-dependency') plan = plan.map(a => a.id === x.id ? { ...a, depends: a.depends.filter(d => d !== x.from) } : a);
    if (x.type === 'new-activity') plan = [...plan, x.activity];
  }
  return plan;
}

export function compareScenario(base: Activity[], changes: Change[]) {
  const before = criticalPath(base), after = criticalPath(applyChanges(base, changes));
  return {
    durationBefore: before.totalDuration, durationAfter: after.totalDuration, deltaDays: after.totalDuration - before.totalDuration,
    pathBefore: before.path, pathAfter: after.path, pathChanged: before.path.join() !== after.path.join()
  };
}
