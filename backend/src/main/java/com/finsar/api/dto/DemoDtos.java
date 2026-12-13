package com.finsar.api.dto;

import java.util.List;

public final class DemoDtos {

    private DemoDtos() {
    }

    public record DemoScenarioDto(
            String name,
            String accountNumber,
            String expectedTypology,
            String description
    ) {
    }

    public record DemoResetResponse(
            String status,
            String message,
            List<DemoScenarioDto> scenarios,
            String resetAt
    ) {
    }
}
