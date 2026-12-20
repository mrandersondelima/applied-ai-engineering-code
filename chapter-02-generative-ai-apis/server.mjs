// server.mjs
import express from 'express';

const app = express();
app.use(express.json());               // reads the JSON body

app.get('/health', (req, res) => res.json({ ok: true }));

app.post('/add', (req, res) => {
  const { a, b } = req.body;
  if (typeof a !== 'number' || typeof b !== 'number')
    return res.status(400).json({ error: 'a and b must be numbers' });
  res.json({ result: a + b });
});

app.listen(3000, () => console.log('http://localhost:3000'));
