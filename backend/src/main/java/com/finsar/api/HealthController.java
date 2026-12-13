package com.finsar.api;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Liveness plus dependency readiness. The database is required; PGVector is
 * reported when the database supports it and clearly marked otherwise.
 */
@RestController
public class HealthController {

    private static final Logger log = LoggerFactory.getLogger(HealthController.class);

    private final JdbcTemplate jdbcTemplate;

    public HealthController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("service", "finsar-ai");
        body.put("timestamp", Instant.now().toString());

        boolean databaseUp;
        try {
            jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            databaseUp = true;
        } catch (RuntimeException exception) {
            log.warn("Health check database probe failed: {}", exception.getMessage());
            databaseUp = false;
        }
        body.put("database", databaseUp ? "UP" : "DOWN");

        if (databaseUp) {
            body.put("vectorStore", vectorStoreStatus());
        } else {
            body.put("vectorStore", "UNKNOWN");
        }
        body.put("status", databaseUp ? "UP" : "DOWN");
        return ResponseEntity.status(databaseUp ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE).body(body);
    }

    private String vectorStoreStatus() {
        try {
            String version = jdbcTemplate.queryForObject(
                    "SELECT extversion FROM pg_extension WHERE extname = 'vector'", String.class);
            if (version == null) {
                return "MISSING";
            }
            Long chunks = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM regulatory_chunks", Long.class);
            return "UP (pgvector " + version + ", " + (chunks == null ? 0 : chunks) + " regulatory chunks)";
        } catch (RuntimeException exception) {
            // H2 in unit tests, or a PostgreSQL instance without PGVector provisioned.
            return "NOT_APPLICABLE";
        }
    }
}
