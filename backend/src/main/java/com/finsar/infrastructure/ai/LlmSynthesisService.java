package com.finsar.infrastructure.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

/**
 * Optional OpenAI/Groq-compatible synthesis. The deterministic fallback is the
 * default path so a live demo never depends on network access or an API key.
 */
@Service
public class LlmSynthesisService {

    private static final Logger log = LoggerFactory.getLogger(LlmSynthesisService.class);
    private static final String PROMPT_VERSION = "sar-narrative-v2";

    private final ObjectMapper objectMapper;
    private final PiiRedactor piiRedactor;
    private final String openAiKey;
    private final String groqKey;
    private final String openAiModel;
    private final String groqModel;
    private final Duration timeout;
    private final HttpClient httpClient;

    public LlmSynthesisService(ObjectMapper objectMapper,
                               PiiRedactor piiRedactor,
                               @Value("${finsar.ai.openai-api-key:}") String openAiKey,
                               @Value("${finsar.ai.groq-api-key:}") String groqKey,
                               @Value("${finsar.ai.openai-model:gpt-4o-mini}") String openAiModel,
                               @Value("${finsar.ai.groq-model:llama-3.3-70b-versatile}") String groqModel,
                               @Value("${finsar.ai.timeout-seconds:8}") int timeoutSeconds) {
        this.objectMapper = objectMapper;
        this.piiRedactor = piiRedactor;
        this.openAiKey = openAiKey;
        this.groqKey = groqKey;
        this.openAiModel = openAiModel;
        this.groqModel = groqModel;
        this.timeout = Duration.ofSeconds(timeoutSeconds);
        this.httpClient = HttpClient.newBuilder().connectTimeout(timeout).build();
    }

    @Retry(name = "llmProvider")
    @CircuitBreaker(name = "llmProvider", fallbackMethod = "fallbackSynthesis")
    public SynthesisOutcome synthesize(String prompt, String fallbackNarrative) {
        String safePrompt = piiRedactor.redact(prompt);
        if (hasText(openAiKey)) {
            return callProvider(
                    "OPENAI_LLM",
                    "https://api.openai.com/v1/chat/completions",
                    openAiKey,
                    openAiModel,
                    safePrompt
            );
        }
        if (hasText(groqKey)) {
            return callProvider(
                    "GROQ_LLM",
                    "https://api.groq.com/openai/v1/chat/completions",
                    groqKey,
                    groqModel,
                    safePrompt
            );
        }
        return new SynthesisOutcome(fallbackNarrative, "DETERMINISTIC_FALLBACK");
    }

    private SynthesisOutcome fallbackSynthesis(String prompt, String fallbackNarrative, Exception exception) {
        log.warn("LLM circuit breaker fallback [promptVersion={}]: {}", PROMPT_VERSION, exception.getMessage());
        return new SynthesisOutcome(fallbackNarrative, "DETERMINISTIC_FALLBACK");
    }

    public String activeMode() {
        if (hasText(openAiKey)) {
            return "OPENAI_READY";
        }
        if (hasText(groqKey)) {
            return "GROQ_READY";
        }
        return "DETERMINISTIC_FALLBACK";
    }

    private SynthesisOutcome callProvider(String mode, String endpoint, String apiKey, String model,
                                          String prompt) {
        try {
            log.info("SAR narrative synthesis [promptVersion={}, model={}, provider={}]",
                    PROMPT_VERSION, model, mode);
            ObjectNode payload = objectMapper.createObjectNode();
            payload.put("model", model);
            payload.put("temperature", 0.2);
            payload.put("max_tokens", 550);
            ArrayNode messages = payload.putArray("messages");
            ObjectNode system = messages.addObject();
            system.put("role", "system");
            system.put("content", "You are a senior FIU-IND compliance officer drafting a concise, factual suspicious activity report narrative. Never invent amounts or names.");
            ObjectNode user = messages.addObject();
            user.put("role", "user");
            user.put("content", prompt);

            HttpRequest request = HttpRequest.newBuilder(URI.create(endpoint))
                    .timeout(timeout)
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException("LLM provider returned HTTP " + response.statusCode());
            }
            JsonNode root = objectMapper.readTree(response.body());
            String content = root.path("choices").path(0).path("message").path("content").asText("");
            if (!hasText(content)) {
                throw new IllegalStateException("LLM provider returned an empty narrative");
            }
            return new SynthesisOutcome(content.trim(), mode);
        } catch (RuntimeException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new IllegalStateException("LLM synthesis request failed", exception);
        }
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    public record SynthesisOutcome(String narrative, String engineMode) {
    }
}
