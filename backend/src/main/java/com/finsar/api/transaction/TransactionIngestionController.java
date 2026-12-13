package com.finsar.api.transaction;

import com.finsar.api.dto.IngestionDtos.IngestionAcceptedDto;
import com.finsar.api.dto.IngestionDtos.TransactionBatchRequest;
import com.finsar.api.dto.IngestionDtos.TransactionIngestRequest;
import com.finsar.application.ingestion.IngestionService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/transactions")
@PreAuthorize("hasAnyRole('ANALYST','SENIOR_ANALYST','COMPLIANCE_OFFICER','ADMIN')")
@Tag(name = "Transaction Ingestion")
public class TransactionIngestionController {

    private final IngestionService ingestionService;

    public TransactionIngestionController(IngestionService ingestionService) {
        this.ingestionService = ingestionService;
    }

    @PostMapping
    public ResponseEntity<IngestionAcceptedDto> ingest(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody TransactionIngestRequest request) {
        return ResponseEntity.accepted().body(ingestionService.accept(request, idempotencyKey));
    }

    @PostMapping("/batch")
    public ResponseEntity<IngestionAcceptedDto> ingestBatch(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody TransactionBatchRequest request) {
        return ResponseEntity.accepted().body(ingestionService.accept(request.transactions(), idempotencyKey));
    }
}
