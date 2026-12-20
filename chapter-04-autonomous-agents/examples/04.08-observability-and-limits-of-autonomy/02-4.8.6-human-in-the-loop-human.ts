export type Approver = (c: ToolCall, summary: string) => Promise<boolean>;

// In the terminal (for study):
import readline from 'node:readline/promises';
export const terminalApprover: Approver = async (c, summary) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const r = (await rl.question(`Approve? ${summary}\n${JSON.stringify(c.args)} [y/N] `)).trim().toLowerCase();
  rl.close(); return r === 'y';
};

// In tests:
export const alwaysDeny: Approver = async () => false;
