package com.finsar.api.dto;

import java.time.LocalDateTime;

public final class AuditDtos {

    private AuditDtos() {
    }

    public record AuditLogDto(
            Long id,
            String actor,
            String action,
            String entityType,
            String entityId,
            String beforeJson,
            String afterJson,
            String ipAddress,
            LocalDateTime createdAt,
            String previousHash,
            String entryHash
    ) {
    }

    public record AuditVerificationDto(
            boolean valid,
            long entries,
            Long brokenAtId,
            String message
    ) {
    }
}
