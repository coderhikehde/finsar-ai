package com.finsar.domain.sar;

import com.finsar.domain.enums.SarStatus;

public enum SarAction {
    SUBMIT(SarStatus.UNDER_REVIEW),
    APPROVE(SarStatus.APPROVED),
    REJECT(SarStatus.REJECTED),
    ESCALATE(SarStatus.ESCALATED),
    FILE(SarStatus.FILED);

    private final SarStatus targetStatus;

    SarAction(SarStatus targetStatus) {
        this.targetStatus = targetStatus;
    }

    public SarStatus targetStatus() {
        return targetStatus;
    }
}
