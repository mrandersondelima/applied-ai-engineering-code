# Chapter 8 — Designing AI Systems Architecture

Code from the book *Applied AI Engineering*, chapter 8.

## How it is organized

- Files with a path shown in the book (for example `src/llm.ts`) are at that same path. **Each chapter is a cumulative project**: files from later sections use those from earlier ones.
- `examples/<section>/`: book snippets without a path of their own, numbered in the order they appear. Many are continuations of earlier snippets in the same section and do not run on their own.
- `commands/NN.KK.sh`: terminal commands for the section. Run them **step by step**, not as a single script.
- Files with a `_2`, `_3` suffix: second and third versions of the same path, which the book evolves over the chapter; read the section text to choose the version you want.
- `test/` (or `*.test.ts` next to the code): tests. Some were **added while verifying the code** and do not appear in the book; those that do appear in the book are where the text says.

## Dependencies (detected from `import`)

`zod`

Use Node 22 or later. For TypeScript: `npm i -D typescript tsx @types/node`.

## Verification

**What was verified:** Compiles in strict TypeScript; 15 tests pass (resilience, embeddings, BM25 with RRF, recall/MRR, cost decision, SLOs, audit trail, confidence, review queue). The tests found and fixed the break-even point.

**What was not verified:** Kubernetes manifests applied to a cluster, vector databases and real LLMs.
