package com.finsar.infrastructure.rag;

import java.time.LocalDate;

public record RegulatoryMatch(
        String chunkId,
        String source,
        String clause,
        String version,
        LocalDate effectiveDate,
        String title,
        String content,
        double vectorScore,
        double keywordScore,
        double hybridScore
) {
}
