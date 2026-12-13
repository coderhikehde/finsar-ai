package com.finsar.application.audit;

import com.finsar.api.dto.AuditDtos.AuditVerificationDto;
import com.finsar.domain.audit.AuditLogEntry;
import com.finsar.infrastructure.persistence.AuditLogRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AuditServiceTest {

    @Test
    void recordLinksToPreviousEntryHash() {
        AuditLogRepository repository = mock(AuditLogRepository.class);
        AuditLogEntry previous = new AuditLogEntry(
                "analyst", "POST /x", "Controller", "/x", "{}", "{}", "127.0.0.1",
                LocalDateTime.now(), "0".repeat(64), "a".repeat(64)
        );
        when(repository.findTopByOrderByIdDesc()).thenReturn(Optional.of(previous));
        AuditService service = new AuditService(repository);

        service.record("compliance", "POST /y", "Controller", "/y", "{}", "{}", "10.0.0.1");

        ArgumentCaptor<AuditLogEntry> captor = ArgumentCaptor.forClass(AuditLogEntry.class);
        verify(repository).save(captor.capture());
        assertEquals("a".repeat(64), captor.getValue().getPreviousHash());
        assertEquals(64, captor.getValue().getEntryHash().length());
    }

    @Test
    void verifyDetectsTamperingAndAcceptsEmptyChain() {
        AuditLogRepository repository = mock(AuditLogRepository.class);
        when(repository.findAllByOrderByIdAsc()).thenReturn(List.of());
        AuditService service = new AuditService(repository);
        assertTrue(service.verifyChain().valid());

        AuditLogEntry tampered = new AuditLogEntry(
                "analyst", "POST /x", "Controller", "/x", "{}", "{}", "127.0.0.1",
                LocalDateTime.now(), "0".repeat(64), "b".repeat(64)
        );
        when(repository.findAllByOrderByIdAsc()).thenReturn(List.of(tampered));
        AuditVerificationDto result = service.verifyChain();
        assertFalse(result.valid());
        assertEquals(tampered.getId(), result.brokenAtId());
    }
}
