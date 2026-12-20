import 'dotenv/config';
import fs from 'node:fs/promises';
import pg from 'pg';
import OpenAI from 'openai';

const openai = new OpenAI();                       // reads OPENAI_API_KEY
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();

function split(text, size = 1000, overlap = 150) {  // in characters, for simplicity
  const pieces = [];
  for (let i = 0; i < text.length; i += size - overlap) {
    pieces.push(text.slice(i, i + size));
    if (i + size >= text.length) break;
  }
  return pieces;
}

async function embed(texts) {
  const r = await openai.embeddings.create({ model: 'text-embedding-3-small', input: texts });
  return r.data.map(d => d.embedding);
}

const files = process.argv.slice(2);              // node index.mjs docs/a.md docs/b.md
for (const file of files) {
  const text = await fs.readFile(file, 'utf8');
  const pieces = split(text);
  const vectors = await embed(pieces);
  for (let i = 0; i < pieces.length; i++) {
    await db.query(
      'INSERT INTO chunks (source, content, embedding) VALUES ($1, $2, $3)',
      [file, pieces[i], JSON.stringify(vectors[i])]   // pgvector accepts '[0.1,0.2,...]'
    );
  }
  console.log(`${file}: ${pieces.length} chunks`);
}
await db.end();
