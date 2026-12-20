// inside a handler of the 'reports' server
const billing = await getMcpClient('billing');   // already-connected Client (pool, reuse)
const r = await billing.callTool({ name: 'list-delinquent', arguments: { daysMin: 60 } });
