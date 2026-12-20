// scripts/check-architecture.ts
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export interface Violation { file: string; rule: string; detail: string }

const FORBIDDEN_SDKS = [/from ['"](openai|@anthropic-ai\/sdk|@google\/genai|@google\/generative-ai)['"]/];
const KEY_PATTERN = /\b(sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,})\b/;

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap(n => {
    const p = join(dir, n);
    if (n === 'node_modules' || n.startsWith('.')) return [];
    return statSync(p).isDirectory() ? listFiles(p) : /\.(ts|js|json|yaml|yml)$/.test(n) ? [p] : [];
  });
}

/** `text` and `file` are parameters so the rule can be tested without touching the disk. */
export function checkFile(file: string, text: string): Violation[] {
  const v: Violation[] = [];
  const isAdapter = file.endsWith('platform/adapters.ts');
  if (!isAdapter && file.endsWith('.ts') && FORBIDDEN_SDKS.some(r => r.test(text)))
    v.push({ file, rule: 'coupling', detail: 'Provider SDK imported outside platform/adapters.ts' });
  if (file.includes('/product/') && /from ['"][^'"]*platform\/(?!contract|policies)[^'"]*['"]/.test(text))
    v.push({ file, rule: 'layers', detail: 'product imports the platform from the inside; use the kit interfaces' });
  if (KEY_PATTERN.test(text)) v.push({ file, rule: 'secrets', detail: 'possible API key in the code' });
  return v;
}

export function checkProject(root: string): Violation[] {
  return listFiles(root).flatMap(f => checkFile(relative(root, f).replaceAll('\\', '/'), readFileSync(f, 'utf8')));
}

// Use in CI: tsx scripts/check-architecture.ts  (a nonzero exit breaks the pipeline)
if (process.argv[1]?.endsWith('check-architecture.ts')) {
  const v = checkProject(process.argv[2] ?? 'src');
  for (const x of v) console.error(`[${x.rule}] ${x.file}: ${x.detail}`);
  process.exit(v.length ? 1 : 0);
}
