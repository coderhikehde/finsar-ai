# RAG Evaluation

**Test set:** 20 anomaly-to-clause pairs in `backend/src/test/resources/rag-eval.json`.

**Retriever under test:** local Spring AI `EmbeddingModel` with hybrid scoring
(0.7 × cosine similarity + 0.3 × keyword overlap) over the chunked RBI / PMLA /
FATF markdown corpus.

**Result (measured 2026-12-13):**

```text
RAG_EVAL hit@3=1.000 (20/20)
```

Run it with:

```bash
cd backend
mvn -q -Dtest=RagEvaluationTest test
```

The production PGVector retriever uses the same embedding input and hybrid
weighting, with PostgreSQL full-text rank replacing the in-test keyword score.
This evaluation is a retrieval sanity check, not a legal-accuracy claim.
