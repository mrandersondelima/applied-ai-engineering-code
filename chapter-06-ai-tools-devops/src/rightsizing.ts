// src/rightsizing.ts
export interface ContainerUsage { name: string; cpuRequest: number; memRequestMi: number; cpuP95: number; memP99Mi: number }

export function recommend(u: ContainerUsage, slack = 0.2) {
  const round = (v: number, step: number) => Math.max(step, Math.ceil(v / step) * step);
  const cpu = +round(u.cpuP95 * (1 + slack), 0.05).toFixed(2);               // cores (steps of 50m)
  const mem = round(u.memP99Mi * (1 + slack), 16);                           // MiB (steps of 16)
  const cpuSavingsPct = u.cpuRequest > 0 ? Math.round(100 * (1 - cpu / u.cpuRequest)) : 0;
  const memSavingsPct = u.memRequestMi > 0 ? Math.round(100 * (1 - mem / u.memRequestMi)) : 0;
  const risk = (cpu < u.cpuRequest * 0.3 || mem < u.memRequestMi * 0.3) ? 'medium: reduction above 70%, validate under load' : 'low';
  return { container: u.name, requests: { cpu, memoryMi: mem }, cpuSavingsPct, memSavingsPct, risk };
}
