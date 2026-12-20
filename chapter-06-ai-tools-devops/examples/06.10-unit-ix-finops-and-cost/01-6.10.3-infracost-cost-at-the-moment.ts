export function costGate(diff: { totalMonthlyCost?: string; diffTotalMonthlyCost?: string }, monthlyLimit = 500) {
  const delta = Number(diff.diffTotalMonthlyCost ?? 0);
  return delta > monthlyLimit ? { ok: false, reason: `Estimated increase of ${delta.toFixed(2)}/month exceeds ${monthlyLimit}; requires approval` } : { ok: true, reason: `Estimated change: ${delta.toFixed(2)}/month` };
}
