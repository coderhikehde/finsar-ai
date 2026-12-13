package com.finsar.domain.sar;

import com.finsar.domain.enums.SarStatus;

import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

public final class SarLifecycle {

    private static final Map<SarStatus, Set<SarStatus>> ALLOWED = new EnumMap<>(SarStatus.class);

    static {
        ALLOWED.put(SarStatus.DRAFT, EnumSet.of(SarStatus.UNDER_REVIEW));
        ALLOWED.put(SarStatus.UNDER_REVIEW, EnumSet.of(SarStatus.APPROVED, SarStatus.REJECTED, SarStatus.ESCALATED));
        ALLOWED.put(SarStatus.ESCALATED, EnumSet.of(SarStatus.UNDER_REVIEW, SarStatus.APPROVED, SarStatus.REJECTED));
        ALLOWED.put(SarStatus.APPROVED, EnumSet.of(SarStatus.FILED));
        ALLOWED.put(SarStatus.REJECTED, EnumSet.noneOf(SarStatus.class));
        ALLOWED.put(SarStatus.FILED, EnumSet.noneOf(SarStatus.class));
    }

    private SarLifecycle() {
    }

    public static boolean canTransition(SarStatus from, SarStatus to) {
        return ALLOWED.getOrDefault(from, Set.of()).contains(to);
    }

    public static Set<SarStatus> allowedTargets(SarStatus from) {
        return Set.copyOf(ALLOWED.getOrDefault(from, Set.of()));
    }
}
