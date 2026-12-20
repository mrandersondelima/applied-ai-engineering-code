const e = await fetch('http://localhost:11434/api/embed', {
  method: 'POST',
  body: JSON.stringify({ model: 'nomic-embed-text', input: ['text 1', 'text 2'] }),
});
const { embeddings } = await e.json();   // remember: the dimension changes (e.g., 768); adjust the VECTOR(n)
