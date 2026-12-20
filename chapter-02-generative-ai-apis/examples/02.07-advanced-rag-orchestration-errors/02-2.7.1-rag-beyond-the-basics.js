-- text column for lexical search
ALTER TABLE chunks ADD COLUMN IF NOT EXISTS tsv tsvector
  GENERATED ALWAYS AS (to_tsvector('english', content)) STORED;
CREATE INDEX IF NOT EXISTS chunks_tsv ON chunks USING gin (tsv);

-- lexical list
SELECT id FROM chunks
 WHERE tsv @@ plainto_tsquery('english', $1)
 ORDER BY ts_rank(tsv, plainto_tsquery('english', $1)) DESC LIMIT 20;

-- vector list
SELECT id FROM chunks ORDER BY embedding <=> $1 LIMIT 20;
