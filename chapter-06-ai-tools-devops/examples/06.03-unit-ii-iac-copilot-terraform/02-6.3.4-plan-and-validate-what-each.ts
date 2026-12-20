interface Change { address: string; type: string; change: { actions: string[]; after?: any } }
export function summarizePlan(plan: { resource_changes?: Change[] }) {
  const rc = plan.resource_changes ?? [];
  const count = { create: 0, update: 0, destroy: 0, replace: 0 };
  const alerts: string[] = [];
  for (const r of rc) {
    const a = r.change.actions;
    if (a.includes('delete') && a.includes('create')) { count.replace++; alerts.push(`REPLACEMENT (destroys and recreates): ${r.address}`); }
    else if (a.includes('delete')) { count.destroy++; alerts.push(`DESTRUCTION: ${r.address}`); }
    else if (a.includes('create')) count.create++;
    else if (a.includes('update')) count.update++;
  }
  return { total: rc.length, ...count, alerts };
}
