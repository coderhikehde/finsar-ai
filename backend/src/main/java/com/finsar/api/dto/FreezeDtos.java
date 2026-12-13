package com.finsar.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class FreezeDtos {

    private FreezeDtos() {
    }

    public record CreateFreezeRequest(
            @NotBlank @Size(max = 32) String accountNumber,
            @NotBlank @Size(max = 1000) String reason
    ) {
    }

    public record FreezeDecisionRequest(@Size(max = 1000) String comment) {
    }

    public record FreezeRequestDto(
            Long id,
            String accountNumber,
            String reason,
            String requestedBy,
            LocalDateTime requestedAt,
            String status,
            String decidedBy,
            LocalDateTime decidedAt,
            String decisionComment
    ) {
    }
}
