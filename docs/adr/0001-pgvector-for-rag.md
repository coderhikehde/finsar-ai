# ADR 0001 - Use PGVector for regulatory retrieval

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

The regulatory corpus is small, changes infrequently, and must be stored alongside transaction and SAR data. A separate vector database would add another operational dependency, backup process and network boundary.

## Decision

Store regulatory chunks and their embeddings in PostgreSQL using the `vector` extension. Retrieval combines cosine similarity with PostgreSQL full-text rank in one SQL query.

## Consequences

- One database to operate, back up and secure.
- Hybrid vector + keyword search is available without data movement.
- The embedding dimension (1536) is coupled to the chosen embedding model; changing models requires a migration/reindex.
- For very large corpora or multi-tenant isolation, a dedicated vector store may become appropriate later.
