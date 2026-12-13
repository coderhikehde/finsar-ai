package com.finsar.infrastructure.rag;

import java.time.LocalDate;

public record RegulatoryChunk(
        String chunkId,
        String source,
        String clause,
        String version,
        LocalDate effectiveDate,
        String title,
        String tags,
        String content,
        int chunkIndex
) {
}
