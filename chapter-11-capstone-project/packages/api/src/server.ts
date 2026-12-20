// packages/api/src/server.ts
import { createApp } from './app.js';
// ... assemble the dependencies (pg store, real providers, keys from the database) ...
const app = createApp(deps);
await app.listen({ port: cfg.PORT, host: '0.0.0.0' });
// Clean shutdown: app.close() on SIGTERM, so as not to lose in-flight requests.
process.on('SIGTERM', () => { void app.close(); });
