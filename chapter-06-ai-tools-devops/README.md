# Chapter 6 — AI Tools for DevOps

Code from the book *Applied AI Engineering*, chapter 6.

## How it is organized

- Files with a path shown in the book (for example `src/llm.ts`) are at that same path. **Each chapter is a cumulative project**: files from later sections use those from earlier ones.
- `examples/<section>/`: book snippets without a path of their own, numbered in the order they appear. Many are continuations of earlier snippets in the same section and do not run on their own.
- `commands/NN.KK.sh`: terminal commands for the section. Run them **step by step**, not as a single script.
- Files with a `_2`, `_3` suffix: second and third versions of the same path, which the book evolves over the chapter; read the section text to choose the version you want.
- `test/` (or `*.test.ts` next to the code): tests. Some were **added while verifying the code** and do not appear in the book; those that do appear in the book are where the text says.

> The files in this chapter import files from **Chapter 4** (for example `src/llm.ts`). Copy the Chapter 4 folder as a base (`chapter-04-autonomous-agents/`) and overlay this one on top.

## Dependencies (detected from `import`)

`@aws-sdk/client-bedrock-runtime`, `@pulumi/aws`, `@slack/bolt`, `express`, `prom-client`, `yaml`, `zod`

Use Node 22 or later. For TypeScript: `npm i -D typescript tsx @types/node`.

## Verification

**What was verified:** Compiles in strict TypeScript; 7 own tests pass (commands, approval policy, triage, CI log summary, Slack signature against the documentation reference value, manifest validation and pod diagnosis). Syntax validation of YAML, shell, HCL and JSON.

**What was not verified:** Real Kubernetes, Terraform, Argo CD, CI and Slack; `platform/copilot/test/golden.test.ts` is a skeleton that needs your own files in `test/golden/`.
