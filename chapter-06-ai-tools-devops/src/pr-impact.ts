// src/pr-impact.ts
export interface ChangedFile { path: string; additions: number; removals: number }

export function classifyRisk(files: ChangedFile[]) {
  const total = files.reduce((s, a) => s + a.additions + a.removals, 0);
  const signals: string[] = []; let points = 0;
  const touches = (re: RegExp) => files.some(a => re.test(a.path));
  if (touches(/(^|\/)(Dockerfile|docker-compose|\.github\/workflows|\.gitlab-ci|Jenkinsfile)/)) { points += 3; signals.push('Changes build/pipeline'); }
  if (touches(/\.(tf|tfvars)$|(^|\/)(helm|k8s|manifests)\//)) { points += 3; signals.push('Changes infrastructure'); }
  if (touches(/(migrations?|schema)\b/i)) { points += 3; signals.push('Changes database/migration'); }
  if (touches(/(auth|login|permission|secret|crypto)/i)) { points += 2; signals.push('Touches authentication/security'); }
  if (touches(/package(-lock)?\.json$|pnpm-lock|yarn\.lock|requirements\.txt|go\.mod/)) { points += 1; signals.push('Changes dependencies'); }
  if (total > 800) { points += 2; signals.push(`Large change (${total} lines)`); }
  const noTests = files.some(a => /src\//.test(a.path)) && !files.some(a => /(test|spec)/i.test(a.path));
  if (noTests) { points += 2; signals.push('Code changed without tests'); }
  return { level: points >= 6 ? 'high' : points >= 3 ? 'medium' : 'low', points, signals };
}
