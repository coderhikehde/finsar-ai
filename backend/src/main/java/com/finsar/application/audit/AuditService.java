package com.finsar.application.audit;

import com.finsar.api.dto.AuditDtos.AuditLogDto;
import com.finsar.api.dto.AuditDtos.AuditVerificationDto;
import com.finsar.domain.audit.AuditLogEntry;
import com.finsar.infrastructure.persistence.AuditLogRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;

@Service
public class AuditService {

    private static final String GENESIS_HASH = "0".repeat(64);

    private final AuditLogRepository repository;

    public AuditService(AuditLogRepository repository) {
        this.repository = repository;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public synchronized void record(String actor, String action, String entityType, String entityId,
                                    String beforeJson, String afterJson, String ipAddress) {
        String previousHash = repository.findTopByOrderByIdDesc()
                .map(AuditLogEntry::getEntryHash)
                .orElse(GENESIS_HASH);
        LocalDateTime createdAt = LocalDateTime.now();
        String entryHash = hash(previousHash, actor, action, entityType, entityId,
                beforeJson, afterJson, ipAddress, createdAt);
        repository.save(new AuditLogEntry(
                actor,
                action,
                entityType,
                entityId,
                beforeJson,
                afterJson,
                ipAddress,
                createdAt,
                previousHash,
                entryHash
        ));
    }

    @Transactional(readOnly = true)
    public Page<AuditLogDto> query(String actor, String action, String entityType,
                                   LocalDateTime from, LocalDateTime to, Pageable pageable) {
        Specification<AuditLogEntry> specification = (root, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (actor != null && !actor.isBlank()) {
                predicates.add(builder.equal(root.get("actor"), actor));
            }
            if (action != null && !action.isBlank()) {
                predicates.add(builder.like(builder.lower(root.get("action")), "%" + action.toLowerCase() + "%"));
            }
            if (entityType != null && !entityType.isBlank()) {
                predicates.add(builder.equal(root.get("entityType"), entityType));
            }
            if (from != null) {
                predicates.add(builder.greaterThanOrEqualTo(root.get("createdAt"), from));
            }
            if (to != null) {
                predicates.add(builder.lessThanOrEqualTo(root.get("createdAt"), to));
            }
            return predicates.isEmpty() ? builder.conjunction() : builder.and(predicates.toArray(Predicate[]::new));
        };
        return repository.findAll(specification, pageable).map(this::toDto);
    }

    @Transactional(readOnly = true)
    public AuditVerificationDto verifyChain() {
        List<AuditLogEntry> entries = repository.findAllByOrderByIdAsc();
        String previous = GENESIS_HASH;
        for (AuditLogEntry entry : entries) {
            String expected = hash(
                    entry.getPreviousHash(),
                    entry.getActor(),
                    entry.getAction(),
                    entry.getEntityType(),
                    entry.getEntityId(),
                    entry.getBeforeJson(),
                    entry.getAfterJson(),
                    entry.getIpAddress(),
                    entry.getCreatedAt()
            );
            if (!previous.equals(entry.getPreviousHash()) || !expected.equals(entry.getEntryHash())) {
                return new AuditVerificationDto(false, entries.size(), entry.getId(),
                        "Hash chain broken at audit entry " + entry.getId());
            }
            previous = entry.getEntryHash();
        }
        return new AuditVerificationDto(true, entries.size(), null, "Audit hash chain is intact");
    }

    private AuditLogDto toDto(AuditLogEntry entry) {
        return new AuditLogDto(
                entry.getId(),
                entry.getActor(),
                entry.getAction(),
                entry.getEntityType(),
                entry.getEntityId(),
                entry.getBeforeJson(),
                entry.getAfterJson(),
                entry.getIpAddress(),
                entry.getCreatedAt(),
                entry.getPreviousHash(),
                entry.getEntryHash()
        );
    }

    private String hash(String previousHash, String actor, String action, String entityType,
                        String entityId, String beforeJson, String afterJson,
                        String ipAddress, LocalDateTime createdAt) {
        String canonical = String.join("|",
                safe(previousHash),
                safe(actor),
                safe(action),
                safe(entityType),
                safe(entityId),
                safe(beforeJson),
                safe(afterJson),
                safe(ipAddress),
                createdAt == null ? "" : createdAt.toString()
        );
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(canonical.getBytes(StandardCharsets.UTF_8))
            );
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable", exception);
        }
    }

    private String safe(String value) {
        return value == null ? "" : value;
    }
}
