package com.finsar.infrastructure.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

import java.math.BigDecimal;

@ConfigurationProperties(prefix = "finsar.detection")
public record DetectionProperties(
        @DefaultValue("10") int windowMinutes,
        @DefaultValue Structuring structuring,
        @DefaultValue RapidPassThrough rapidPassThrough,
        @DefaultValue Layering layering,
        @DefaultValue IncomeMismatch incomeMismatch,
        @DefaultValue CrossBorder crossBorder
) {

    public record Structuring(
            @DefaultValue("45000") BigDecimal lowerBound,
            @DefaultValue("50000") BigDecimal threshold,
            @DefaultValue("3") int minCount,
            @DefaultValue("45") int score
    ) {
    }

    public record RapidPassThrough(
            @DefaultValue("90") double minRetentionPercent,
            @DefaultValue("15") double maxMinutes,
            @DefaultValue("20") int score
    ) {
    }

    public record Layering(
            @DefaultValue("5") int minCounterparties,
            @DefaultValue("3") int minInflows,
            @DefaultValue("2") int minOutflows,
            @DefaultValue("30") int baseScore,
            @DefaultValue("10") int maxBonus
    ) {
    }

    public record IncomeMismatch(
            @DefaultValue("5") double multipleThreshold,
            @DefaultValue("25") int score
    ) {
    }

    public record CrossBorder(
            @DefaultValue("1") int minCount,
            @DefaultValue("6") int baseScore,
            @DefaultValue("3") int elevatedMinCount,
            @DefaultValue("12") int elevatedScore
    ) {
    }
}
