package com.finsar.infrastructure.rag;

import org.springframework.ai.document.Document;
import org.springframework.ai.embedding.Embedding;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingRequest;
import org.springframework.ai.embedding.EmbeddingResponse;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Deterministic, offline embedding model used by default so the demo needs no
 * API key or downloaded ONNX weights. It uses hashed unigrams and bigrams with
 * L2 normalization. The interface is Spring AI's EmbeddingModel, so an OpenAI
 * implementation can be selected by configuration.
 */
public class LocalHashEmbeddingModel implements EmbeddingModel {

    public static final int DIMENSIONS = 1536;

    private static final Set<String> STOP_WORDS = Set.of(
            "the", "a", "an", "and", "or", "of", "to", "in", "for", "on", "by", "with",
            "shall", "be", "is", "are", "as", "that", "this", "from", "at", "any", "all", "must"
    );

    @Override
    public EmbeddingResponse call(EmbeddingRequest request) {
        List<Embedding> embeddings = new ArrayList<>();
        List<String> instructions = request.getInstructions();
        for (int i = 0; i < instructions.size(); i++) {
            embeddings.add(new Embedding(embed(instructions.get(i)), i));
        }
        return new EmbeddingResponse(embeddings);
    }

    @Override
    public float[] embed(Document document) {
        return embed(document.getText());
    }

    @Override
    public float[] embed(String text) {
        float[] vector = new float[DIMENSIONS];
        List<String> tokens = tokens(text);
        for (int i = 0; i < tokens.size(); i++) {
            add(vector, tokens.get(i), 1.0f);
            if (i + 1 < tokens.size()) {
                add(vector, tokens.get(i) + " " + tokens.get(i + 1), 0.55f);
            }
        }
        return normalize(vector);
    }

    @Override
    public int dimensions() {
        return DIMENSIONS;
    }

    private void add(float[] vector, String token, float weight) {
        int bucket = Math.floorMod(token.hashCode(), DIMENSIONS);
        vector[bucket] += weight;
    }

    private List<String> tokens(String text) {
        if (text == null) {
            return List.of();
        }
        return Arrays.stream(text.toLowerCase(Locale.ROOT).split("[^a-z0-9₹]+"))
                .map(token -> token.length() > 4 && token.endsWith("s")
                        ? token.substring(0, token.length() - 1)
                        : token)
                .filter(token -> token.length() > 1 && !STOP_WORDS.contains(token))
                .toList();
    }

    private float[] normalize(float[] vector) {
        double norm = 0.0;
        for (float value : vector) {
            norm += value * value;
        }
        if (norm == 0.0) {
            return vector;
        }
        float divisor = (float) Math.sqrt(norm);
        for (int i = 0; i < vector.length; i++) {
            vector[i] = vector[i] / divisor;
        }
        return vector;
    }
}
