// src/lora/memory.ts
export type Mode = 'full' | 'lora_fp16' | 'qlora_4bit';

export const loraParams = (d: number, k: number, r: number) => r * (d + k);

/** Rule-of-thumb estimate, without activations. `trainable` only applies to LoRA and QLoRA. */
export function estimateMemoryGB(params: number, mode: Mode, trainable = 0) {
  const GB = 1e9;
  const weights = (mode === 'qlora_4bit' ? 0.5 : 2) * params;
  const training = mode === 'full' ? 14 * params : 16 * trainable;      // gradients + optimizer state + 32-bit copy
  return { weightsGB: weights / GB, trainingGB: training / GB, totalGB: (weights + training) / GB };
}
// estimateMemoryGB(7e9, 'full').totalGB      === 112
// estimateMemoryGB(7e9, 'lora_fp16', 4_194_304).totalGB   ~ 14.07
// estimateMemoryGB(7e9, 'qlora_4bit', 4_194_304).totalGB  ~ 3.57
