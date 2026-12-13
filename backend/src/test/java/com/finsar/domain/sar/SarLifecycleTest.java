package com.finsar.domain.sar;

import com.finsar.domain.enums.SarStatus;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SarLifecycleTest {

    @Test
    void permitsTheMakerCheckerHappyPath() {
        assertTrue(SarLifecycle.canTransition(SarStatus.DRAFT, SarStatus.UNDER_REVIEW));
        assertTrue(SarLifecycle.canTransition(SarStatus.UNDER_REVIEW, SarStatus.APPROVED));
        assertTrue(SarLifecycle.canTransition(SarStatus.APPROVED, SarStatus.FILED));
    }

    @Test
    void permitsEscalationAndReturnFromEscalation() {
        assertTrue(SarLifecycle.canTransition(SarStatus.UNDER_REVIEW, SarStatus.ESCALATED));
        assertTrue(SarLifecycle.canTransition(SarStatus.ESCALATED, SarStatus.UNDER_REVIEW));
        assertTrue(SarLifecycle.canTransition(SarStatus.ESCALATED, SarStatus.APPROVED));
        assertTrue(SarLifecycle.canTransition(SarStatus.ESCALATED, SarStatus.REJECTED));
    }

    @Test
    void rejectsSkippedAndTerminalTransitions() {
        assertFalse(SarLifecycle.canTransition(SarStatus.DRAFT, SarStatus.APPROVED));
        assertFalse(SarLifecycle.canTransition(SarStatus.DRAFT, SarStatus.FILED));
        assertFalse(SarLifecycle.canTransition(SarStatus.FILED, SarStatus.UNDER_REVIEW));
        assertFalse(SarLifecycle.canTransition(SarStatus.REJECTED, SarStatus.APPROVED));
    }
}
