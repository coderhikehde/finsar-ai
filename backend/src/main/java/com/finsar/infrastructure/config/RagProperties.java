package com.finsar.infrastructure.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties(prefix = "finsar.rag")
public record RagProperties(
        @DefaultValue("700") int chunkSize,
        @DefaultValue("0.7") double vectorWeight,
        @DefaultValue("0.3") double keywordWeight,
        @DefaultValue("3") int topK
) {
}
