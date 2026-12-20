import 'dotenv/config';
import pg from 'pg';
import OpenAI from 'openai';

const openai = new OpenAI();
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();

const question = process.argv.slice(2).join(' ');

// 1. embedding of the question
const { data } = await openai.embeddings.create({
  model: 'text-embedding-3-small', input: question,
});

// 2. search for the 4 nearest chunks (cosine)
const { rows } = await db.query(
  `SELECT source, content, 1 - (embedding <=> $1) AS similarity
     FROM chunks
    ORDER BY embedding <=> $1
    LIMIT 4`,
  [JSON.stringify(data[0].embedding)]
);

// 3. prompt with context
const context = rows.map((r, i) => `[${i + 1}] (${r.source})\n${r.content}`).join('\n\n');

const response = await openai.chat.completions.create({
  model: 'gpt-6-luna',                // use the model you prefer (Chapter 2)
  temperature: 0.1,
  messages: [
    { role: 'system', content:
      'Answer using ONLY the provided context. ' +
      'Cite the sources as [1], [2]. If the answer is not in the context, say you do not know.' },
    { role: 'user', content: `Context:\n${context}\n\nQuestion: ${question}` },
  ],
});

console.log(response.choices[0].message.content);
console.log('\nSources:', rows.map(r => `${r.source} (${r.similarity.toFixed(2)})`).join(', '));
await db.end();
