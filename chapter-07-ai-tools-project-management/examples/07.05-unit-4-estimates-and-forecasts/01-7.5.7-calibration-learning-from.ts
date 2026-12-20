export function calibration(hist: { estimated: number; actual: number; optimistic?: number; pessimistic?: number }[]) {
  const ratios = hist.filter(h => h.estimated > 0).map(h => h.actual / h.estimated).sort((a, b) => a - b);
  const withRange = hist.filter(h => h.optimistic !== undefined && h.pessimistic !== undefined);
  const inside = withRange.filter(h => h.actual >= h.optimistic! && h.actual <= h.pessimistic!).length;
  return {
    n: ratios.length,
    medianRatio: ratios.length ? +ratios[Math.floor(ratios.length / 2)].toFixed(2) : null,
    p85Ratio: ratios.length ? +ratios[Math.min(ratios.length - 1, Math.ceil(0.85 * ratios.length) - 1)].toFixed(2) : null,
    rangeCoverage: withRange.length ? +(inside / withRange.length).toFixed(2) : null
  };
}
