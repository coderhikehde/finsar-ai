DROP TABLE IF EXISTS regulatory_clause_embeddings;

CREATE TABLE regulatory_chunks (
    id             BIGSERIAL PRIMARY KEY,
    chunk_id       VARCHAR(180) NOT NULL UNIQUE,
    source         VARCHAR(255) NOT NULL,
    clause         VARCHAR(64)  NOT NULL,
    version        VARCHAR(32)  NOT NULL,
    effective_date DATE,
    title          VARCHAR(255) NOT NULL,
    tags           VARCHAR(512) NOT NULL DEFAULT '',
    content        TEXT         NOT NULL,
    embedding      vector(1536) NOT NULL,
    created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_regulatory_chunks_embedding
    ON regulatory_chunks USING hnsw (embedding vector_cosine_ops);

CREATE INDEX idx_regulatory_chunks_fts
    ON regulatory_chunks
    USING GIN (to_tsvector('english', content || ' ' || title || ' ' || tags));
