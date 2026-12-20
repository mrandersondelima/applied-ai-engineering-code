// src/data/split.ts
const fnv1a = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

export type Partition = 'train' | 'validation' | 'test';

export function partitionOfGroup(group: string, salt = 'v1', weights = { train: 80, validation: 10 }): Partition {
  const b = fnv1a(`${salt}:${group}`) % 100;
  return b < weights.train ? 'train' : b < weights.train + weights.validation ? 'validation' : 'test';
}

export function split<T>(items: T[], group: (i: T) => string, salt = 'v1', weights = { train: 80, validation: 10 }): Record<Partition, T[]> {
  const r: Record<Partition, T[]> = { train: [], validation: [], test: [] };
  for (const i of items) r[partitionOfGroup(group(i), salt, weights)].push(i);
  return r;
}
