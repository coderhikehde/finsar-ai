package com.finsar.infrastructure.observability;

import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Component
public class AmlMetrics {

    private final MeterRegistry registry;

    public AmlMetrics(MeterRegistry registry) {
        this.registry = registry;
    }

    public void investigationCompleted(String typology, int riskScore) {
        registry.counter("finsar.investigations.completed",
                "typology", typology,
                "riskBand", riskBand(riskScore)).increment();
    }

    public void detectionDuration(String typology, long nanos) {
        registry.timer("finsar.detection.duration", "typology", typology)
                .record(Duration.ofNanos(Math.max(0, nanos)));
    }

    public void llmOutcome(String mode) {
        registry.counter("finsar.llm.outcome", "mode", mode).increment();
    }

    public void alertsCreated(String typology, int count) {
        if (count > 0) {
            registry.counter("finsar.alerts.created", "typology", typology).increment(count);
        }
    }

    private String riskBand(int riskScore) {
        if (riskScore >= 90) {
            return "CRITICAL";
        }
        if (riskScore >= 70) {
            return "HIGH";
        }
        if (riskScore >= 40) {
            return "MEDIUM";
        }
        return "LOW";
    }
}
