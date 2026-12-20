// src/lora/quantization.ts
/** Symmetric absmax quantization of a vector with `bits` bits (integers from -(2^(b-1)-1) to 2^(b-1)-1). */
export function quantizeAbsmax(w: number[], bits: number) {
  const level = 2 ** (bits - 1) - 1;
  const maximum = Math.max(...w.map(Math.abs));
  if (maximum === 0) return { q: w.map(() => 0), scale: 1, restored: w.map(() => 0), maxError: 0 };
  const scale = level / maximum;
  const q = w.map(x => Math.round(x * scale));
  const restored = q.map(v => v / scale);
  const maxError = Math.max(...w.map((x, i) => Math.abs(x - restored[i])));
  return { q, scale, restored, maxError };
}
// quantizeAbsmax([0.1, -0.5, 0.25, 0.9], 4) -> q = [1, -4, 2, 7], scale ~ 7.78, maxError ~ 0.029
