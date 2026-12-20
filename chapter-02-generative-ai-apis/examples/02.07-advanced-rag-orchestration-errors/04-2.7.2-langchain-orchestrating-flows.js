import { z } from 'zod';

const Analysis = z.object({
  sentiment: z.enum(['positive', 'neutral', 'negative']),
  urgency: z.number().int().min(1).max(5),
  summary: z.string(),
});

const parser = ChatPromptTemplate.fromMessages([
  ['system', 'Analyze the customer message.'], ['human', '{msg}'],
]).pipe(model.withStructuredOutput(Analysis));

console.log(await parser.invoke({ msg: 'My order has not arrived and this is the third time!' }));
