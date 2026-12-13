package com.finsar.infrastructure.rag;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class EmbeddingConfig {

    @Bean
    @ConditionalOnProperty(prefix = "finsar.rag", name = "embedding-provider",
            havingValue = "local", matchIfMissing = true)
    public EmbeddingModel localHashEmbeddingModel() {
        return new LocalHashEmbeddingModel();
    }

    @Bean
    @ConditionalOnProperty(prefix = "finsar.rag", name = "embedding-provider", havingValue = "openai")
    public EmbeddingModel openAiEmbeddingModel(
            ObjectMapper objectMapper,
            @Value("${finsar.ai.openai-api-key:}") String apiKey,
            @Value("${finsar.rag.openai-embedding-model:text-embedding-3-small}") String model) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException(
                    "finsar.rag.embedding-provider=openai requires OPENAI_API_KEY"
            );
        }
        return new OpenAiEmbeddingModel(objectMapper, apiKey, model);
    }
}
