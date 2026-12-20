# Project: Coffee Shop (front end)

## Stack
- Strict TypeScript, Vite, components as Web Components (no frameworks).
- Tests: Vitest + jsdom. Run: `npm test`. Type checking: `npm run typecheck`.

## UI rules
- Use ONLY CSS variables from `src/styles/tokens.css`. No literal colors.
- Semantic HTML; every field with <label>; visible focus; AA contrast.
- Components in `src/components/<name>/` with `<name>.ts`, `<name>.css`, and `<name>.test.ts`.
- Never use innerHTML with data coming from outside; use textContent.

## Process
- Before coding, describe the plan in up to 5 lines.
- After editing, run `npm run typecheck && npm test` and fix until it passes.
- Do not install new dependencies without asking.
- Never edit files outside `src/` and `test/`.
