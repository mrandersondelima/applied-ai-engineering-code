// src/requirements.ts
import * as z from 'zod/v4';

export const Scenario = z.object({
  title: z.string().min(3),
  given: z.array(z.string().min(3)).min(1),
  when: z.array(z.string().min(3)).min(1),
  then: z.array(z.string().min(3)).min(1)
});

export const Story = z.object({
  title: z.string().min(5).max(120),
  role: z.string().min(2),
  want: z.string().min(5),
  so: z.string().min(5),                                  // the benefit is mandatory
  criteria: z.array(Scenario).min(1).max(8),
  sourceQuote: z.string().default(''),                    // literal excerpt from the source; empty = assumption
  assumptions: z.array(z.string()).default([]),
  nonFunctional: z.array(z.string()).default([])
});

export const Epic = z.object({
  title: z.string().min(5).max(120),
  goal: z.string().min(10),
  stories: z.array(Story).min(1).max(15)
});

export const Extraction = z.object({
  epics: z.array(Epic).min(1),
  openQuestions: z.array(z.object({ question: z.string().min(5), reason: z.string().min(5) })).default([])
});
export type ExtractionT = z.infer<typeof Extraction>;
export type StoryT = z.infer<typeof Story>;
