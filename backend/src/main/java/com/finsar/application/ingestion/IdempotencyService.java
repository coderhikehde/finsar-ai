package com.finsar.application.ingestion;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.finsar.api.dto.IngestionDtos.IngestionAcceptedDto;
import com.finsar.domain.alert.IdempotencyRecord;
import com.finsar.infrastructure.persistence.IdempotencyRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

@Service
public class IdempotencyService {

    private final IdempotencyRepository repository;
    private final ObjectMapper objectMapper;

    public IdempotencyService(IdempotencyRepository repository, ObjectMapper objectMapper) {
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public Optional<IngestionAcceptedDto> replay(String key, String requestHash) {
        return repository.findById(key).map(record -> {
            if (!record.getRequestHash().equals(requestHash)) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Idempotency-Key was already used with a different request payload"
                );
            }
            IngestionAcceptedDto original = deserialize(record.getResponseJson());
            return new IngestionAcceptedDto(
                    original.requestId(),
                    original.status(),
                    original.accepted(),
                    original.idempotencyKey(),
                    true
            );
        });
    }

    @Transactional
    public void store(String key, String requestHash, IngestionAcceptedDto response) {
        repository.save(new IdempotencyRecord(key, requestHash, serialize(response)));
    }

    private String serialize(IngestionAcceptedDto response) {
        try {
            return objectMapper.writeValueAsString(response);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Unable to serialize idempotent response", exception);
        }
    }

    private IngestionAcceptedDto deserialize(String json) {
        try {
            return objectMapper.readValue(json, IngestionAcceptedDto.class);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Unable to read idempotent response", exception);
        }
    }
}
