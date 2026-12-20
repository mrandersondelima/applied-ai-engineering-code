export const REACT_PROMPT = `You solve tasks in cycles. In each cycle:
1) write in ONE sentence what you know and what is missing (Thought);
2) if information is missing, call ONE tool (Action);
3) read the result (Observation) and repeat.
If the tool returns an ERROR, fix the arguments or try another approach; do not repeat the same call with the same arguments.
When you have the answer, respond with a final answer and cite where each piece of data came from.`;

// usage: runAgent(llm, tools, goal, { system: REACT_PROMPT })
