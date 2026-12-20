# .agents/skills/component/SKILL.md
---
name: component
description: Creates a web component following the project's rules (AGENTS.md). Use when asked for a new UI component.
---
When creating the requested component, in src/components/<name>/:
Step 1: describe the plan. Step 2: implement. Step 3: write the tests (rendering, attributes,
accessibility, hostile input). Step 4: run `npm run typecheck && npm test` and fix.
At the end, list the files created and the decisions.
