// src/platform/budget.ts
import type { LLM, Msg } from '../kit/llm.js';
import type { Level } from '../simulation/model.js';
import { BudgetError } from './llm-gateway.js';

export type BudgetState = 'normal' | 'alert' | 'degraded' | 'blocked';
const ORDER: Level[] = ['small', 'medium', 'large'];

export class BudgetControl {
  private spent = new Map<string, number>();
  constructor(private limitUSD: Record<string, number>, private bands = { alert: 0.8, degraded: 0.9 }) {}
  record(team: string, costUSD: number) { this.spent.set(team, (this.spent.get(team) ?? 0) + costUSD); }
  usage(team: string): number {
    const l = this.limitUSD[team];
    if (l === undefined || l <= 0) throw new Error(`Team without a defined budget: ${team}`);
    return (this.spent.get(team) ?? 0) / l;
  }
  state(team: string): BudgetState {
    const c = this.usage(team);
    return c >= 1 ? 'blocked' : c >= this.bands.degraded ? 'degraded' : c >= this.bands.alert ? 'alert' : 'normal';
  }
  /** The most expensive tier allowed right now. `null` = blocked (the product must have a defined behavior for this). */
  maxLevel(team: string): Level | null {
    switch (this.state(team)) { case 'blocked': return null; case 'degraded': return 'small'; default: return 'large'; }
  }
  newPeriod() { this.spent.clear(); }
}

/** Chooses the requested tier, but never above what the budget allows; records the real cost. */
export function withBudget(levels: Record<Level, LLM>, ctrl: BudgetControl, team: string, choose: (msgs: Msg[]) => Level): LLM {
  return { name: `budgeted(${team})`, async chat(msgs, op) {
    const max = ctrl.maxLevel(team);
    if (max === null) throw new BudgetError(team);
    const requested = choose(msgs);
    const level = ORDER.indexOf(requested) > ORDER.indexOf(max) ? max : requested;
    const r = await levels[level].chat(msgs, op);
    ctrl.record(team, r.costUSD);
    return r;
  } };
}

export class TaskCeilingError extends Error {
  constructor(readonly reason: 'cost' | 'calls', readonly spendUSD: number, readonly calls: number) { super(`Task ceiling reached (${reason})`); this.name = 'TaskCeilingError'; }
}

/** Create ONE per task. It counts the call BEFORE running it; the spending may exceed the ceiling by at most one call. */
export function withTaskCeiling(llm: LLM, o: { ceilingUSD: number; maxCalls: number }): LLM & { spendUSD(): number; calls(): number } {
  let spend = 0, n = 0;
  return { name: `ceiling(${llm.name})`, spendUSD: () => spend, calls: () => n,
    async chat(msgs, op) {
      if (n >= o.maxCalls) throw new TaskCeilingError('calls', spend, n);
      if (spend >= o.ceilingUSD) throw new TaskCeilingError('cost', spend, n);
      n++;
      const r = await llm.chat(msgs, op); spend += r.costUSD; return r;
    } };
}

/** Linear projection of the month's spending. With seasonality (end-of-month peaks), use a projection by day of the week or from history. */
export function projectMonth(spendSoFarUSD: number, currentDay: number, daysInMonth: number): number {
  if (currentDay < 1 || currentDay > daysInMonth) throw new Error('Invalid day');
  return (spendSoFarUSD / currentDay) * daysInMonth;
}

const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** Robust z-score (median and MAD): resistant to outliers in the history itself. In absolute value, above about 3.5 usually indicates an anomaly. */
export function robustScore(history: number[], current: number): number {
  if (history.length < 5) throw new Error('Insufficient history (minimum 5 points)');
  const med = median(history), mad = median(history.map(x => Math.abs(x - med)));
  if (mad === 0) return current === med ? 0 : current > med ? Infinity : -Infinity;
  return (0.6745 * (current - med)) / mad;
}
