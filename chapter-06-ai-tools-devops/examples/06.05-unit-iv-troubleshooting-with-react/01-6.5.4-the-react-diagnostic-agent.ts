// logs with limits and masking
const SECRET = /(password|token|secret|authorization|api[_-]?key)\s*[=:]\s*\S+/gi;
export async function safeLogs(ns: string, pod: string, container: string, previous = false, lines = 200) {
  if (!/^[a-z0-9.-]{1,253}$/.test(pod) || !/^[a-z0-9-]{1,63}$/.test(ns) || !/^[a-z0-9-]{1,63}$/.test(container)) throw new Error('Invalid argument');
  const n = Math.min(Math.max(1, Math.floor(lines)), 200);
  const args = ['-n', ns, 'logs', pod, '-c', container, `--tail=${n}`, ...(previous ? ['--previous'] : [])];
  const { stdout } = await sh('kubectl', args, { timeout: 15_000, maxBuffer: 2_000_000 });
  return stdout.replace(SECRET, '$1=[REDACTED]');
}
