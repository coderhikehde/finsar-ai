package com.finsar.application.ingestion;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.finsar.api.dto.IngestionDtos.IngestionAcceptedDto;
import com.finsar.api.dto.IngestionDtos.TransactionIngestRequest;
import com.finsar.infrastructure.messaging.IngestionQueue;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.RejectedExecutionException;

@Service
public class IngestionService {

    private static final Logger log = LoggerFactory.getLogger(IngestionService.class);

    private final IngestionQueue ingestionQueue;
    private final IngestionProcessingService processingService;
    private final IdempotencyService idempotencyService;
    private final ObjectMapper objectMapper;

    public IngestionService(IngestionQueue ingestionQueue,
                            IngestionProcessingService processingService,
                            IdempotencyService idempotencyService,
                            ObjectMapper objectMapper) {
        this.ingestionQueue = ingestionQueue;
        this.processingService = processingService;
        this.idempotencyService = idempotencyService;
        this.objectMapper = objectMapper;
    }

    public IngestionAcceptedDto accept(TransactionIngestRequest request, String idempotencyKey) {
        return accept(List.of(request), idempotencyKey);
    }

    public IngestionAcceptedDto accept(List<TransactionIngestRequest> requests, String idempotencyKey) {
        validateKey(idempotencyKey);
        List<TransactionIngestRequest> immutableRequests = List.copyOf(requests);
        String requestHash = hash(immutableRequests);

        return idempotencyService.replay(idempotencyKey, requestHash).orElseGet(() -> {
            String requestId = UUID.randomUUID().toString();
            try {
                ingestionQueue.submit(() -> {
                    try {
                        processingService.process(immutableRequests);
                    } catch (Exception exception) {
                        log.error("Async transaction ingestion failed [requestId={}]", requestId, exception);
                    }
                });
            } catch (RejectedExecutionException exception) {
                throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Ingestion queue is full; retry with exponential backoff"
                );
            }

            IngestionAcceptedDto response = new IngestionAcceptedDto(
                    requestId,
                    "QUEUED",
                    immutableRequests.size(),
                    idempotencyKey,
                    false
            );
            idempotencyService.store(idempotencyKey, requestHash, response);
            return response;
        });
    }

    private void validateKey(String idempotencyKey) {
        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Idempotency-Key header is required");
        }
        if (idempotencyKey.length() > 128) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Idempotency-Key must be at most 128 characters");
        }
    }

    private String hash(List<TransactionIngestRequest> requests) {
        try {
            byte[] payload = objectMapper.writeValueAsString(requests).getBytes(StandardCharsets.UTF_8);
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(payload);
            return HexFormat.of().formatHex(digest);
        } catch (JsonProcessingException | NoSuchAlgorithmException exception) {
            throw new IllegalStateException("Unable to fingerprint ingestion request", exception);
        }
    }
}
