package com.finsar.infrastructure.rag;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.io.InputStream;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RagEvaluationTest {

    private final RegulationCorpusLoader loader = new RegulationCorpusLoader();
    private final RegulationChunker chunker = new RegulationChunker();
    private final LocalHashEmbeddingModel embeddingModel = new LocalHashEmbeddingModel();

    @Test
    void reportsHitAtThreeOnTwentyAnomalyPairs() throws Exception {
        List<EvalPair> pairs = loadPairs();
        List<RegulatoryChunk> chunks = loader.load().stream()
                .flatMap(document -> chunker.chunk(document, 700).stream())
                .toList();

        int hits = 0;
        for (EvalPair pair : pairs) {
            float[] queryVector = embeddingModel.embed(pair.query());
            List<RankedChunk> ranked = chunks.stream()
                    .map(chunk -> new RankedChunk(
                            chunk,
                            0.7 * cosine(queryVector, embeddingModel.embed(RegulatoryEmbeddingText.forChunk(chunk)))
                                    + 0.3 * keywordScore(pair.query(), chunk)
                    ))
                    .sorted(Comparator.comparingDouble(RankedChunk::score).reversed())
                    .toList();
            boolean hit = ranked.stream()
                    .limit(3)
                    .anyMatch(candidate -> candidate.chunk().clause().equals(pair.expectedClause()));
            if (hit) {
                hits++;
            }
        }

        double hitAtThree = hits / (double) pairs.size();
        System.out.printf("RAG_EVAL hit@3=%.3f (%d/%d)%n", hitAtThree, hits, pairs.size());
        assertTrue(hitAtThree >= 0.8, "hit@3 below 0.80: " + hitAtThree);
    }

    private List<EvalPair> loadPairs() throws Exception {
        ObjectMapper objectMapper = new ObjectMapper();
        try (InputStream inputStream = getClass().getResourceAsStream("/rag-eval.json")) {
            assertNotNull(inputStream);
            return objectMapper.readValue(inputStream, new TypeReference<>() {
            });
        }
    }

    private double cosine(float[] left, float[] right) {
        double dot = 0.0;
        for (int i = 0; i < left.length; i++) {
            dot += left[i] * right[i];
        }
        return Math.max(0.0, dot);
    }

    private double keywordScore(String query, RegulatoryChunk chunk) {
        Set<String> queryTokens = tokens(query);
        if (queryTokens.isEmpty()) {
            return 0.0;
        }
        Set<String> chunkTokens = tokens(chunk.content() + " " + chunk.title() + " " + chunk.tags());
        long overlap = queryTokens.stream().filter(chunkTokens::contains).count();
        return Math.min(1.0, overlap / (double) queryTokens.size());
    }

    private Set<String> tokens(String value) {
        return Arrays.stream(value.toLowerCase(Locale.ROOT).split("[^a-z0-9]+"))
                .filter(token -> token.length() > 1)
                .collect(Collectors.toSet());
    }

    private record EvalPair(String query, String expectedClause) {
    }

    private record RankedChunk(RegulatoryChunk chunk, double score) {
    }
}
