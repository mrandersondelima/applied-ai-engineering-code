import { MemorySaver } from '@langchain/langgraph';

const agent = new StateGraph(State) /* ...nodes and edges... */ .compile({ checkpointer: new MemorySaver() });

const cfg = { configurable: { thread_id: 'conversation-42' } };
await agent.invoke({ msgs: [{ role: 'user', content: 'Hi, I am Ana' }] }, cfg);
await agent.invoke({ msgs: [{ role: 'user', content: 'What is my name?' }] }, cfg);   // same thread: continues
