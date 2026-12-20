# Chapter 1 — Fundamentals of AI and LLMs for Programmers

Code from the book *Applied AI Engineering*, chapter 1.

## How it is organized

- Files with a path shown in the book (for example `src/llm.ts`) are at that same path. **Each chapter is a cumulative project**: files from later sections use those from earlier ones.
- `examples/<section>/`: book snippets without a path of their own, numbered in the order they appear. Many are continuations of earlier snippets in the same section and do not run on their own.
- `commands/NN.KK.sh`: terminal commands for the section. Run them **step by step**, not as a single script.
- Files with a `_2`, `_3` suffix: second and third versions of the same path, which the book evolves over the chapter; read the section text to choose the version you want.
- `test/` (or `*.test.ts` next to the code): tests. Some were **added while verifying the code** and do not appear in the book; those that do appear in the book are where the text says.

## Dependencies (detected from `import`)

`@modelcontextprotocol/server`, `@tensorflow-models/pose-detection`, `@tensorflow/tfjs`, `dotenv`, `openai`, `pg`, `zod`

Use Node 22 or later. For TypeScript: `npm i -D typescript tsx @types/node`.

## Verification

**What was verified:** The JavaScript examples were run on Node 22 (in isolation or in sequence within each section): math, tensors and neural-network training with TensorFlow.js (classification and regression), a neural network from scratch, tokenization and attention, embeddings and similarity search.

**What was not verified:** Snippets that need a browser (camera, canvas, vision models), a PostgreSQL server, Ollama/OpenRouter or API keys.
