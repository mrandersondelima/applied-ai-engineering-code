// src/platform/server.ts
import http from 'node:http';

let ready = false, closing = false, inFlight = 0;

export function start(handle: (req: http.IncomingMessage, res: http.ServerResponse) => Promise<void>, port = 8080) {
  const server = http.createServer(async (req, res) => {
    if (req.url === '/healthz') { res.writeHead(200).end('ok'); return; }                                   // alive: the process responds
    if (req.url === '/readyz') { res.writeHead(ready && !closing ? 200 : 503).end(); return; }       // ready to receive traffic
    inFlight++; res.on('close', () => { inFlight--; });
    try { await handle(req, res); } catch { if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' }); res.end(JSON.stringify({ code: 'internal_error', retryable: true })); }
  });
  server.listen(port, () => { ready = true; });                                                         // only "ready" after listening (and after loading the configuration)

  process.on('SIGTERM', () => {
    closing = true;                                                                                       // 1. /readyz becomes 503: it leaves the route
    server.close(() => process.exit(0));                                                                   // 2. stops accepting new connections; waits for the ones in flight
    server.closeIdleConnections?.();                                                                       //    (idle connections do not hold up the shutdown)
    setTimeout(() => process.exit(1), 65_000).unref();                                                       // 3. ceiling: less than terminationGracePeriodSeconds
  });
  return { server, inFlight: () => inFlight };
}
