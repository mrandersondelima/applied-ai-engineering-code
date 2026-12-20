const GrowthArgs = z.object({ before: z.number(), after: z.number() });
export const growth: Tool<typeof GrowthArgs> = {
  name: 'calculate-growth',
  description: 'Percentage change between two values (after - before) / before.',
  args: GrowthArgs,
  async run({ before, after }) {
    if (before === 0) throw new Error('Initial value is zero: change is undefined');
    return `${(((after - before) / before) * 100).toFixed(1)}%`;
  }
};
