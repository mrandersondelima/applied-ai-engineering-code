// src/graph.ts
import { Annotation, StateGraph, START, END } from '@langchain/langgraph';
import type { LLM, Msg } from './llm.js';
import { Toolbox } from './tools.js';

const State = Annotation.Root({
  msgs: Annotation<Msg[]>({ reducer: (current, update) => current.concat(update), default: () => [] }),
  steps: Annotation<number>({ reducer: (_a, n) => n, default: () => 0 }),
  error: Annotation<string | null>({ reducer: (_a, n) => n, default: () => null })
});
type S = typeof State.State;

export function buildAgent(llm: LLM, tools: Toolbox, maxSteps = 8) {
  const modelNode = async (s: S) => {
    const r = await llm.chat(s.msgs, tools.specs());
    return { msgs: [{ role: 'assistant', content: r.content, toolCalls: r.toolCalls } as Msg], steps: s.steps + 1 };
  };

  const toolsNode = async (s: S) => {
    const last = s.msgs.at(-1)!;
    const outputs: Msg[] = [];
    for (const c of last.toolCalls ?? []) {
      const o = await tools.run(c);
      outputs.push({ role: 'tool', toolCallId: c.id, content: o.error ? `ERROR: ${o.text}` : o.text });
    }
    return { msgs: outputs };
  };

  const route = (s: S): 'tools' | typeof END => {
    const last = s.msgs.at(-1)!;
    if (s.steps >= maxSteps) return END;                    // step limit in the graph too
    return last.toolCalls?.length ? 'tools' : END;
  };

  return new StateGraph(State)
    .addNode('model', modelNode)
    .addNode('tools', toolsNode)
    .addEdge(START, 'model')
    .addConditionalEdges('model', route, ['tools', END])
    .addEdge('tools', 'model')
    .compile();
}
