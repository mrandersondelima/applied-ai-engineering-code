// READ tools: safe for an autonomous agent
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const sh = promisify(execFile);

const CAN_READ = new Set(['pods', 'deployments', 'services', 'events', 'nodes', 'hpa']);

export async function kubectlGet(resource: string, ns: string) {
  if (!CAN_READ.has(resource)) throw new Error(`Resource not allowed: ${resource}`);
  if (!/^[a-z0-9-]{1,63}$/.test(ns)) throw new Error('Invalid namespace');
  const { stdout } = await sh('kubectl', ['-n', ns, 'get', resource, '-o', 'json'], { timeout: 15_000, maxBuffer: 5_000_000 });
  return stdout;                      // no shell: arguments in an array prevent command injection
}
