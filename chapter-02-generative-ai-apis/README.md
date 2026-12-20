# Chapter 2 — Generative AI APIs and Prompt Engineering

Code from the book *Applied AI Engineering*, chapter 2.

## How it is organized

- Files with a path shown in the book (for example `src/llm.ts`) are at that same path. **Each chapter is a cumulative project**: files from later sections use those from earlier ones.
- `examples/<section>/`: book snippets without a path of their own, numbered in the order they appear. Many are continuations of earlier snippets in the same section and do not run on their own.
- `commands/NN.KK.sh`: terminal commands for the section. Run them **step by step**, not as a single script.
- Files with a `_2`, `_3` suffix: second and third versions of the same path, which the book evolves over the chapter; read the section text to choose the version you want.
- `test/` (or `*.test.ts` next to the code): tests. Some were **added while verifying the code** and do not appear in the book; those that do appear in the book are where the text says.

## Dependencies (detected from `import`)

`@anthropic-ai/sdk`, `@google/genai`, `@huggingface/inference`, `@langchain/core`, `@langchain/openai`, `dotenv`, `express`, `express-rate-limit`, `jsonwebtoken`, `openai`, `pino`, `sharp`, `zod`

Use Node 22 or later. For TypeScript: `npm i -D typescript tsx @types/node`.

## Verification

**What was verified:** All modules load without errors and the chapter's 3 tests pass (provider replaced by a test double). Requires any `JWT_SECRET` (16 characters or more) and any `OPENAI_API_KEY` in the test environment.

**What was not verified:** Real calls to the AI APIs; the tickets repository is an in-memory test double (`src/repos/tickets.mjs`).
