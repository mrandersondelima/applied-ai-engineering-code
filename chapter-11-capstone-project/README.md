# Chapter 11 — Capstone Project

Code from the book *Applied AI Engineering*, chapter 11.

## How it is organized

- Files with a path shown in the book (for example `src/llm.ts`) are at that same path. **Each chapter is a cumulative project**: files from later sections use those from earlier ones.
- `examples/<section>/`: book snippets without a path of their own, numbered in the order they appear. Many are continuations of earlier snippets in the same section and do not run on their own.
- `commands/NN.KK.sh`: terminal commands for the section. Run them **step by step**, not as a single script.
- Files with a `_2`, `_3` suffix: second and third versions of the same path, which the book evolves over the chapter; read the section text to choose the version you want.
- `test/` (or `*.test.ts` next to the code): tests. Some were **added while verifying the code** and do not appear in the book; those that do appear in the book are where the text says.

## Dependencies (detected from `import`)

`@angular/common`, `@angular/core`, `@angular/forms`, `@google/adk`, `@modelcontextprotocol/client`, `@modelcontextprotocol/fastify`, `@modelcontextprotocol/node`, `@modelcontextprotocol/server`, `fastify`, `pg`, `rxjs`, `vitest`, `zod`

Use Node 22 or later. For TypeScript: `npm i -D typescript tsx @types/node`.

## Verification

**What was verified:** The monorepo was assembled: core, api and mcp compile in strict TypeScript; 23 tests pass in Vitest (RAG with test doubles, tenant isolation, agent, planning, API and a real MCP server over HTTP); the Angular front end compiles and its test (2) passes. The SQL was parsed for syntax.

**What was not verified:** PostgreSQL with pgvector and RLS, Docker, Kubernetes, CI and real LLM providers. `packages/api/src/server.ts` and `packages/agent/src/agent.ts` are sketches that depend on your production pieces.
