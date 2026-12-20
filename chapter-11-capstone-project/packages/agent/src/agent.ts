// packages/agent/src/agent.ts   (the file that "adk web" loads during development)
import { createLiveBaseAgent } from './livebase-agent.js';
import { buildDevDeps } from './dev.js'; // uses the in-memory store + a file of examples

export const rootAgent = createLiveBaseAgent('demo', await buildDevDeps());
