const cases = [
  { input: 'I loved the service!', expected: 'positive' },
  { input: 'Terrible, I will never buy again', expected: 'negative' },
];
let hits = 0;
for (const c of cases) {
  const resp = await classify(c.input);   // your API call (Chapter 2)
  if (resp.trim().toLowerCase() === c.expected) hits++;
}
console.log(`${hits}/${cases.length}`);
