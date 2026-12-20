CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS chunks (
  id        SERIAL PRIMARY KEY,
  source     TEXT NOT NULL,
  content  TEXT NOT NULL,
  embedding VECTOR(1536)          -- dimension of the embedding model
);

CREATE INDEX IF NOT EXISTS chunks_hnsw
  ON chunks USING hnsw (embedding vector_cosine_ops);
