package com.finsar.infrastructure.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties(prefix = "finsar.security")
public record SecurityProperties(
        @DefaultValue("http://localhost:3000") String allowedOrigins,
        @DefaultValue("dev-only-finsar-jwt-secret-change-me-please-32+chars") String jwtSecret,
        @DefaultValue("900") long accessTokenSeconds,
        @DefaultValue("604800") long refreshTokenSeconds,
        @DefaultValue("") String demoPassword,
        @DefaultValue("false") boolean cookieSecure,
        @DefaultValue("5242880") long maxRequestBytes
) {
    public String[] allowedOriginArray() {
        return allowedOrigins.split("\\s*,\\s*");
    }
}
