// src/generate-workflow.ts
import { readdir, readFile } from 'node:fs/promises';
import YAML from 'yaml';                            // npm i yaml

export async function inspectRepo(root: string) {
  const files = new Set(await readdir(root));
  const pkg = files.has('package.json') ? JSON.parse(await readFile(`${root}/package.json`, 'utf8')) : null;
  return {
    language: pkg ? 'node' : files.has('pyproject.toml') || files.has('requirements.txt') ? 'python' : files.has('go.mod') ? 'go' : 'unknown',
    packageManager: files.has('pnpm-lock.yaml') ? 'pnpm' : files.has('yarn.lock') ? 'yarn' : files.has('package-lock.json') ? 'npm' : null,
    scripts: pkg ? Object.keys(pkg.scripts ?? {}) : [],
    hasDockerfile: files.has('Dockerfile')
  };
}

export function validateWorkflow(yaml: string): string[] {
  const errors: string[] = [];
  let doc: any;
  try { doc = YAML.parse(yaml); } catch (e) { return [`Invalid YAML: ${(e as Error).message}`]; }
  if (!doc?.jobs || typeof doc.jobs !== 'object') errors.push('No jobs');
  if (!doc?.permissions) errors.push('Define `permissions` at the top (least privilege)');
  for (const [name, job] of Object.entries<any>(doc?.jobs ?? {})) {
    if (!job['runs-on'] && !job.uses) errors.push(`Job ${name} has no runs-on`);
    for (const st of job.steps ?? []) {
      if (typeof st.uses === 'string' && /@(main|master|latest)$/.test(st.uses)) errors.push(`Unpinned action: ${st.uses}`);
      if (typeof st.run === 'string' && /\$\{\{\s*github\.event\.(issue|pull_request|comment|head_commit)\.[^}]*(title|body|message|ref)/.test(st.run)) errors.push('Possible script injection: event input used directly in run');
      if (typeof st.run === 'string' && /secrets\.[A-Z_]+/.test(st.run) && /echo|cat\s+/.test(st.run)) errors.push('Secret possibly exposed in a log');
    }
    for (const dep of [].concat(job.needs ?? [])) if (!doc.jobs[dep]) errors.push(`Job ${name} depends on ${dep}, which does not exist`);
  }
  return errors;
}
