package com.finsar.api.dto;

import com.finsar.domain.enums.Channel;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class IngestionDtos {

    private IngestionDtos() {
    }

    public record TransactionIngestRequest(
            @NotBlank @Size(max = 64) String fromAccount,
            @NotBlank @Size(max = 64) String toAccount,
            @NotNull @DecimalMin("0.01") @Digits(integer = 16, fraction = 2) BigDecimal amount,
            LocalDateTime timestamp,
            @NotNull Channel channel,
            @Size(max = 512) String flagReason,
            @Size(max = 56) String country
    ) {
    }

    public record TransactionBatchRequest(
            @NotEmpty @Size(max = 1000) List<@Valid TransactionIngestRequest> transactions
    ) {
    }

    public record IngestionAcceptedDto(
            String requestId,
            String status,
            int accepted,
            String idempotencyKey,
            boolean duplicate
    ) {
    }
}
