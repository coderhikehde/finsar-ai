package com.finsar.infrastructure.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties(prefix = "finsar.ingestion")
public record IngestionProperties(
        @DefaultValue("1000") int queueCapacity,
        @DefaultValue("8") int workers
) {
}
