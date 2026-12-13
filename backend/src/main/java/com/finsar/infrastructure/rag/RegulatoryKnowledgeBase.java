package com.finsar.infrastructure.rag;

import com.finsar.api.dto.AmlDtos.RegulatoryClauseDto;
import com.finsar.infrastructure.config.RagProperties;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Locale;

/**
 * Hybrid PGVector retrieval over the RBI/PMLA/FATF corpus. Vector cosine
 * similarity is combined with PostgreSQL full-text rank; every returned clause
 * is a stored chunk that can be traced back to its source document.
 */
@Component
public class RegulatoryKnowledgeBase {

    private final PgVectorRegulatoryStore store;
    private final EmbeddingModel embeddingModel;
    private final RagProperties properties;

    public RegulatoryKnowledgeBase(PgVectorRegulatoryStore store,
                                   EmbeddingModel embeddingModel,
                                   RagProperties properties) {
        this.store = store;
        this.embeddingModel = embeddingModel;
        this.properties = properties;
    }

    @Cacheable(value = "regulations", key = "#anomalyType + ':' + #topK")
    public List<RegulatoryClauseDto> search(String anomalyType, int topK) {
        String query = expandQuery(anomalyType);
        int limit = topK > 0 ? topK : properties.topK();
        List<RegulatoryMatch> matches = store.hybridSearch(embeddingModel.embed(query), query, limit);
        if (matches.isEmpty()) {
            throw new IllegalStateException("PGVector regulatory index is empty; ingestion has not completed");
        }
        return matches.stream()
                .map(match -> new RegulatoryClauseDto(
                        match.chunkId(),
                        match.source(),
                        match.clause(),
                        match.title(),
                        match.content(),
                        match.vectorScore()
                ))
                .toList();
    }

    private String expandQuery(String anomalyType) {
        String normalized = anomalyType == null ? "" : anomalyType.toUpperCase(Locale.ROOT);
        if (normalized.contains("SMURF") || normalized.contains("STRUCT")) {
            return "structuring smurfing pan threshold 50000 below upi imps "
                    + "velocity consolidation rapid transfer";
        }
        if (normalized.contains("LAYER") || normalized.contains("MULE") || normalized.contains("PASS")) {
            return "rapid pass through mule layering retention inflow outflow shell company "
                    + "cross border wire transfer beneficiary high risk";
        }
        if (normalized.contains("CROSS") || normalized.contains("SWIFT")) {
            return "cross border wire transfer originator beneficiary shell company high risk jurisdiction";
        }
        return anomalyType + " suspicious transaction aml kyc enhanced due diligence reporting";
    }
}
