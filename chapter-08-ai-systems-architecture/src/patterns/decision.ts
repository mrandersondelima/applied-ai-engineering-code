// src/patterns/decision.ts
export interface Alternative {
  name: string;
  costPerRequestUSD: number;       // infrastructure, tokens
  monthlyFixedCostUSD: number;     // amortized development, maintenance, evaluation
  errorRate: number;               // 0..1, measured on an evaluation set
  costPerErrorUSD: number;         // rework, refund, lost customer
  p95LatencyMs: number;
}

export function monthlyCost(a: Alternative, requestsPerMonth: number) {
  const operation = a.costPerRequestUSD * requestsPerMonth;
  const errors = a.errorRate * requestsPerMonth * a.costPerErrorUSD;
  return { operation: +operation.toFixed(2), fixed: a.monthlyFixedCostUSD, errors: +errors.toFixed(2), total: +(operation + a.monthlyFixedCostUSD + errors).toFixed(2) };
}

/** Volume from which A becomes cheaper than B (null if never or always). */
export function breakEven(a: Alternative, b: Alternative): number | null {
  const varA = a.costPerRequestUSD + a.errorRate * a.costPerErrorUSD, varB = b.costPerRequestUSD + b.errorRate * b.costPerErrorUSD;
  const dv = varA - varB, df = b.monthlyFixedCostUSD - a.monthlyFixedCostUSD;     // A < B  <=>  varA*N + fixedA < varB*N + fixedB
  if (dv >= 0) return null;                  // if A does not have a lower variable cost, it never becomes cheaper "from" some volume
  const n = df / dv;
  return n > 0 ? Math.ceil(n) : null;
}
