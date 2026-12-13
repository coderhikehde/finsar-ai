package com.finsar.infrastructure.persistence;

import com.finsar.domain.audit.AuditLogEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;

public interface AuditLogRepository extends JpaRepository<AuditLogEntry, Long>, JpaSpecificationExecutor<AuditLogEntry> {
    Optional<AuditLogEntry> findTopByOrderByIdDesc();

    List<AuditLogEntry> findAllByOrderByIdAsc();
}
