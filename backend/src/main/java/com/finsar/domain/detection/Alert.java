package com.finsar.domain.detection;

import com.finsar.domain.enums.Typology;

import java.util.Map;

public record Alert(
        String ruleId,
        Severity severity,
        int scoreContribution,
        String title,
        Map<String, String> evidence,
        Typology typology
) {
    public Alert {
        evidence = Map.copyOf(evidence);
    }
}
