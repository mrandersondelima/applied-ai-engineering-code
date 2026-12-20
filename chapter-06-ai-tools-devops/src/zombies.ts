// src/zombies.ts
export interface CloudResource { id: string; type: 'volume' | 'snapshot' | 'ip' | 'lb' | 'vm'; attached?: boolean; createdAt: string; lastUsed?: string; cpuAvgPct?: number; targets?: number; tags: Record<string, string>; monthlyCost: number }

export function zombieSuspects(rs: CloudResource[], today = new Date()) {
  const days = (iso?: string) => iso ? (today.getTime() - new Date(iso).getTime()) / 864e5 : Infinity;
  const out: { id: string; reason: string; monthlyCost: number; owner?: string; confidence: 'high' | 'medium' }[] = [];
  for (const r of rs) {
    if (r.tags['keep'] === 'true') continue;                                   // explicit exception marker
    const owner = r.tags['team'];
    if (r.type === 'volume' && r.attached === false && days(r.createdAt) > 14) out.push({ id: r.id, reason: 'Volume unattached for more than 14 days', monthlyCost: r.monthlyCost, owner, confidence: 'high' });
    if (r.type === 'snapshot' && days(r.createdAt) > 90) out.push({ id: r.id, reason: 'Snapshot older than 90 days', monthlyCost: r.monthlyCost, owner, confidence: 'medium' });
    if (r.type === 'ip' && r.attached === false) out.push({ id: r.id, reason: 'Elastic IP with no association', monthlyCost: r.monthlyCost, owner, confidence: 'high' });
    if (r.type === 'lb' && (r.targets ?? 0) === 0) out.push({ id: r.id, reason: 'Load balancer without targets', monthlyCost: r.monthlyCost, owner, confidence: 'high' });
    if (r.type === 'vm' && (r.cpuAvgPct ?? 100) < 3 && days(r.lastUsed) > 14) out.push({ id: r.id, reason: 'VM with average CPU < 3% and no use for 14 days', monthlyCost: r.monthlyCost, owner, confidence: 'medium' });
  }
  return out.sort((a, b) => b.monthlyCost - a.monthlyCost);
}
