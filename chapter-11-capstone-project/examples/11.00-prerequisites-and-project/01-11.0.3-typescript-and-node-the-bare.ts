// Example: validating external data with zod
import { z } from 'zod';

const Question = z.object({
  text: z.string().min(3).max(2000),
  topK: z.number().int().min(1).max(20).default(5)
});
type Question = z.infer<typeof Question>;

export function readQuestion(input: unknown): Question {
  return Question.parse(input); // throws if invalid
}
