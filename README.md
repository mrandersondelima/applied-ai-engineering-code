# Applied AI Engineering — Book code

All the code examples from the book, split by chapter so you do not have to copy them. The snippets remain in the book; this repository just saves you the typing.

## Structure

| Chapter | Folder |
|---|---|
| 1. Fundamentals of AI and LLMs for Programmers | [`chapter-01-fundamentals-ai-llms`](chapter-01-fundamentals-ai-llms/) |
| 2. Generative AI APIs and Prompt Engineering | [`chapter-02-generative-ai-apis`](chapter-02-generative-ai-apis/) |
| 3. MCP (Model Context Protocol) | [`chapter-03-mcp`](chapter-03-mcp/) |
| 4. Building Autonomous Agents | [`chapter-04-autonomous-agents`](chapter-04-autonomous-agents/) |
| 5. AI Tools for UX & UI | [`chapter-05-ai-tools-ux-ui`](chapter-05-ai-tools-ux-ui/) |
| 6. AI Tools for DevOps | [`chapter-06-ai-tools-devops`](chapter-06-ai-tools-devops/) |
| 7. AI Tools for Project Management | [`chapter-07-ai-tools-project-management`](chapter-07-ai-tools-project-management/) |
| 8. Designing AI Systems Architecture | [`chapter-08-ai-systems-architecture`](chapter-08-ai-systems-architecture/) |
| 9. Data Processing and Model Fine-Tuning | [`chapter-09-data-fine-tuning`](chapter-09-data-fine-tuning/) |
| 10. AI Security and Governance | [`chapter-10-security-governance`](chapter-10-security-governance/) |
| 11. Capstone Project | [`chapter-11-capstone-project`](chapter-11-capstone-project/) |
| 12. Career and Interviews for Applied AI Engineers | [`chapter-12-career-interviews`](chapter-12-career-interviews/) |

**Each chapter is a cumulative project.** Files created in the first sections (for example `src/llm.ts` in Chapter 4) are used by the following sections. That is why the layout is by chapter and not by section. Chapters 5 and 6 reuse files from Chapter 4 (see the README in each).

In each chapter:
- paths such as `src/...` follow exactly the path header shown in the book's code block;
- `examples/` holds snippets without a path, and `commands/` holds the terminal commands.

## How the code was verified

Before publication, all the code was extracted from the book and verified in an environment with Node 22 and Python 3.13, with the real SDKs installed. **What was run:** strict TypeScript type checking (chapters 3 to 12), loading of every module, the tests the book itself includes, and new automated tests for the deterministic logic (dates, statistics, cost, fairness, RAG, approval policy, etc.). YAML, JSON, shell, SQL, HCL and Python were also syntax-checked. A per-chapter summary is in the README of each folder.

**What was not run** (it needs accounts, keys, hardware or infrastructure the verification environment did not have): real calls to AI APIs, GPU training, Kubernetes, Terraform and cloud providers, Docker, Argo CD, CI, PostgreSQL with pgvector, and end-to-end browser tests (Playwright). Run those parts in a development environment first, with a spending limit.

The verification found and fixed errors in the examples themselves (missing imports, types, the calculation of `resolveDeadline` and of the break-even point, invalid GitHub Actions YAML, among others). **The book snippets and this repository were updated together.**

## Notes

- Tests marked as "test double" use fake implementations (LLM, database, CRM) to run without a network.
- No real key is part of the repository. Copy `.env.example` to `.env` and fill in your own; never commit `.env`.
- Model names, prices and APIs change; check the providers' official documentation.

See [`ADAPTATIONS.md`](ADAPTATIONS.md) for how the examples were adapted for an international audience.
