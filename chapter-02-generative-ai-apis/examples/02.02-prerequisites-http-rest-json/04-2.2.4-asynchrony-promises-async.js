async function runWithLimit(items, concurrency, fn) {
  const results = [];
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  return results;
}

// Example: 4 simultaneous calls at most
await runWithLimit(['a','b','c','d','e','f'], 4, async x => { await wait(200); return x.toUpperCase(); });
