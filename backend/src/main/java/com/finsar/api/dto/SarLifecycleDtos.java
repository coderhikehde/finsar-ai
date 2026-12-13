package com.finsar.api.dto;

import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;

public final class SarLifecycleDtos {

    private SarLifecycleDtos() {
    }

    public record SarActionRequest(@Size(max = 2000) String comment) {
    }

    public record SarTransitionDto(
            Long id,
            String fromStatus,
            String toStatus,
            String action,
            String actor,
            String comment,
            LocalDateTime timestamp
    ) {
    }

    public record SarLifecycleDto(
            Long sarId,
            String referenceNumber,
            String status,
            String createdBy,
            List<String> allowedActions,
            List<SarTransitionDto> timeline
    ) {
    }
}
