-- migrations/001_initial.sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  plan text NOT NULL DEFAULT 'team',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  title text NOT NULL,
  content_hash text NOT NULL,
  status text NOT NULL DEFAULT 'pending',   -- pending, indexed, error
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, content_hash)
);

CREATE TABLE chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  position int NOT NULL,
  text text NOT NULL,
  embedding vector(768) NOT NULL            -- match the dimension to the embedding model
);
CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX ON chunks (tenant_id, document_id);

CREATE TABLE usage (
  id bigserial PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  tokens_in int NOT NULL,
  tokens_out int NOT NULL,
  cost_usd numeric(12,6) NOT NULL,
  latency_ms int NOT NULL
);

-- Row-level security: the session reports the current tenant
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE chunks    ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage     ENABLE ROW LEVEL SECURITY;

CREATE POLICY isolation ON documents USING (tenant_id = current_setting('app.tenant_id', true)::uuid);
CREATE POLICY isolation ON chunks    USING (tenant_id = current_setting('app.tenant_id', true)::uuid);
CREATE POLICY isolation ON usage     USING (tenant_id = current_setting('app.tenant_id', true)::uuid);
