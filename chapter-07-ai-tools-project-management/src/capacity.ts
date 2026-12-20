// src/capacity.ts
export interface Person { name: string; percent: number; absenceDays: number; role: string }

export function sprintCapacity(team: Person[], workdays: number, focusFactor = 0.7) {
  const perPerson = team.map(p => ({ name: p.name, role: p.role, available: Math.max(0, workdays * p.percent - p.absenceDays) }));
  const available = perPerson.reduce((s, p) => s + p.available, 0);
  return { perPerson, available: +available.toFixed(1), plannable: +(available * focusFactor).toFixed(1) };
}

/** Velocity forecast adjusted by the capacity relative to the historical average. */
export function expectedVelocity(history: number[], currentCapacity: number, historicalAverageCapacity: number) {
  const mean = history.reduce((s, v) => s + v, 0) / history.length;
  return +(mean * (currentCapacity / historicalAverageCapacity)).toFixed(1);
}
