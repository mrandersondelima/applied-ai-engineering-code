import { execFile } from 'node:child_process'; import { promisify } from 'node:util';
const sh = promisify(execFile);
export const realExecutor: Executor = async (cmd, args, cwd) => {
  try { const { stdout, stderr } = await sh(cmd, args, { cwd, timeout: 120_000, maxBuffer: 10_000_000 }); return { ok: true, output: stdout + stderr }; }
  catch (e: any) { return { ok: false, output: (e.stdout ?? '') + (e.stderr ?? e.message) }; }
};
