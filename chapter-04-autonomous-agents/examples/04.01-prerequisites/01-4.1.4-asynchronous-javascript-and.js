const [a, b] = await Promise.all([toolA(), toolB()]);   // parallel
for (let i = 0; i < 5; i++) { await step(i); }          // sequential
