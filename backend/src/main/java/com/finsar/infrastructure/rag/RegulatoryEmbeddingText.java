package com.finsar.infrastructure.rag;

public final class RegulatoryEmbeddingText {

    private RegulatoryEmbeddingText() {
    }

    /**
     * Clause descriptors carry the semantic signal for vector search; the full
     * chunk content remains indexed by PostgreSQL full-text search.
     */
    public static String forChunk(RegulatoryChunk chunk) {
        return chunk.source() + " " + chunk.clause() + " " + chunk.title() + " " + chunk.tags();
    }
}
