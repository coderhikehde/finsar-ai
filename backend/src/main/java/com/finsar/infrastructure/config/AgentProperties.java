package com.finsar.infrastructure.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties(prefix = "finsar.agent")
public record AgentProperties(
        @DefaultValue("8") int maxSteps,
        @DefaultValue("6000") long maxTokenBudget,
        @DefaultValue("500") long tokenEstimatePerStep
) {
}
