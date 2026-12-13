package com.finsar.application;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.finsar.domain.investigation.InvestigationStep;
import com.finsar.infrastructure.config.AgentProperties;
import com.finsar.infrastructure.persistence.InvestigationStepRepository;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.UUID;
import java.util.function.Supplier;

@Service
public class AgentStepRecorder {

    private final InvestigationStepRepository stepRepository;
    private final AgentProperties properties;
    private final ObjectMapper objectMapper;

    public AgentStepRecorder(InvestigationStepRepository stepRepository,
                             AgentProperties properties,
                             ObjectMapper objectMapper) {
        this.stepRepository = stepRepository;
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    public <T> T record(UUID investigationId, String toolName, Object arguments, Supplier<T> action) {
        long existingSteps = stepRepository.countByInvestigationId(investigationId);
        long existingTokens = stepRepository.sumEstimatedTokens(investigationId);
        if (existingSteps >= properties.maxSteps()) {
            throw new AgentBudgetExceededException("Maximum agent step count reached: " + properties.maxSteps());
        }
        if (existingTokens + properties.tokenEstimatePerStep() > properties.maxTokenBudget()) {
            throw new AgentBudgetExceededException("Agent token budget exhausted: " + properties.maxTokenBudget());
        }

        String argumentsJson = serialize(arguments);
        long started = System.nanoTime();
        try {
            T result = action.get();
            long latencyMs = (System.nanoTime() - started) / 1_000_000L;
            String resultJson = serialize(result);
            int estimatedTokens = Math.max(1, (argumentsJson.length() + resultJson.length()) / 4);
            stepRepository.save(new InvestigationStep(
                    investigationId,
                    (int) existingSteps + 1,
                    toolName,
                    truncate(argumentsJson, 4000),
                    hash(resultJson),
                    truncate(resultJson, 2000),
                    estimatedTokens,
                    latencyMs,
                    "SUCCESS"
            ));
            return result;
        } catch (RuntimeException exception) {
            long latencyMs = (System.nanoTime() - started) / 1_000_000L;
            stepRepository.save(new InvestigationStep(
                    investigationId,
                    (int) existingSteps + 1,
                    toolName,
                    truncate(argumentsJson, 4000),
                    hash(exception.getClass().getName() + ":" + exception.getMessage()),
                    truncate(exception.getClass().getSimpleName() + ": " + exception.getMessage(), 2000),
                    0,
                    latencyMs,
                    "FAILED"
            ));
            throw exception;
        }
    }

    private String serialize(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException exception) {
            return String.valueOf(value);
        }
    }

    private String hash(String value) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8))
            );
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable", exception);
        }
    }

    private String truncate(String value, int maxLength) {
        return value.length() <= maxLength ? value : value.substring(0, maxLength - 1) + "…";
    }
}
