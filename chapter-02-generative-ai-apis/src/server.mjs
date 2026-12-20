// src/server.mjs
import { config } from './config.mjs';
import { createApp } from './app.mjs';
import { createLlmClient } from './llm/client.mjs';
import { createAiService } from './services/ai.mjs';
import { tickets } from './repos/tickets.mjs';    // your existing repository

const aiService = createAiService({ llm: createLlmClient(), tickets });
createApp({ aiService }).listen(config.PORT, () => console.log(`port ${config.PORT}`));
