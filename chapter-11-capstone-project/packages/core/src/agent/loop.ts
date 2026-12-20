// packages/core/src/agent/loop.ts
export interface Message { role: 'user' | 'agent' | 'tool'; content: string }
export type Step = { type: 'answer'; text: string } | { type: 'tool'; name: string; args: unknown };

export interface Tool {
  name: string; description: string; requiresConfirmation?: boolean;
  run(args: unknown): Promise<string>;
}
export interface AgentModel { nextStep(history: Message[], tools: { name: string; description: string }[]): Promise<Step> }

export interface AgentResult { answer: string; steps: number; calls: { name: string; args: unknown; result: string }[]; stoppedBy: 'answer' | 'step_limit' }

export async function runAgent(
  deps: { model: AgentModel; tools: Tool[]; confirm: (name: string, args: unknown) => Promise<boolean>; maxSteps?: number },
  question: string
): Promise<AgentResult> {
  const max = deps.maxSteps ?? 6;
  const history: Message[] = [{ role: 'user', content: question }];
  const calls: AgentResult['calls'] = [];
  const catalog = deps.tools.map(f => ({ name: f.name, description: f.description }));

  for (let steps = 1; steps <= max; steps++) {
    const p = await deps.model.nextStep(history, catalog);
    if (p.type === 'answer') return { answer: p.text, steps, calls, stoppedBy: 'answer' };

    const f = deps.tools.find(x => x.name === p.name);
    let result: string;
    if (!f) result = `ERROR: unknown tool (${p.name})`;
    else if (f.requiresConfirmation && !(await deps.confirm(f.name, p.args))) result = 'REFUSED: the person did not confirm the action';
    else {
      try { result = await f.run(p.args); }
      catch (e) { result = `ERROR: ${(e as Error).message}`; }
    }
    calls.push({ name: p.name, args: p.args, result });
    history.push({ role: 'agent', content: `call ${p.name}` }, { role: 'tool', content: result });
  }
  return { answer: 'I could not finish within the step limit.', steps: max, calls, stoppedBy: 'step_limit' };
}
