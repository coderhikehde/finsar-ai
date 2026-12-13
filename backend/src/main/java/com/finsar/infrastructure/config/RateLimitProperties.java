package com.finsar.infrastructure.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Per-IP request limits. Values are intentionally conservative for the public
 * demo and can be raised for internal deployments.
 */
@ConfigurationProperties(prefix = "finsar.rate-limit")
public record RateLimitProperties(
        @DefaultValue("true") boolean enabled,
        @DefaultValue("5") long loginPerMinute,
        @DefaultValue("120") long generalPerMinute,
        @DefaultValue("5") long investigationPerHour
) {
}
