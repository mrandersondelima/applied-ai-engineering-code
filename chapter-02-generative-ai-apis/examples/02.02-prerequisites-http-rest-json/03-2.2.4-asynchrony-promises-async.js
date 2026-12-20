const wait = ms => new Promise(r => setTimeout(r, ms));

async function task(name, ms) {
  await wait(ms);
  return `${name} done`;
}

// Sequential: ~3s
console.time('sequential');
await task('a', 1000); await task('b', 1000); await task('c', 1000);
console.timeEnd('sequential');

// Parallel: ~1s (when the tasks are independent)
console.time('parallel');
const r = await Promise.all([task('a', 1000), task('b', 1000), task('c', 1000)]);
console.timeEnd('parallel');

// Fault-tolerant parallel: does not abort if one fails
const results = await Promise.allSettled([task('a', 100), Promise.reject(new Error('x'))]);
console.log(results.map(r => r.status));   // ['fulfilled', 'rejected']
