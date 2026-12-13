package com.finsar.application.detection;

import com.finsar.domain.detection.Alert;
import com.finsar.domain.enums.Typology;

import java.util.List;

public record DetectionResult(
        List<Alert> alerts,
        int riskScore,
        Typology typology
) {
    public DetectionResult {
        alerts = List.copyOf(alerts);
    }
}
