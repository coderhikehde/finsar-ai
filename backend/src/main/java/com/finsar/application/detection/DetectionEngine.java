package com.finsar.application.detection;

import com.finsar.domain.detection.Alert;
import com.finsar.domain.enums.Typology;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;

@Service
public class DetectionEngine {

    private final List<DetectionRule> rules;

    public DetectionEngine(List<DetectionRule> rules) {
        this.rules = rules.stream()
                .sorted(Comparator.comparing(DetectionRule::ruleId))
                .toList();
    }

    public DetectionResult evaluate(AccountContext context) {
        List<Alert> alerts = rules.stream()
                .flatMap(rule -> rule.evaluate(context).stream())
                .sorted(Comparator.comparingInt(Alert::scoreContribution).reversed()
                        .thenComparing(Alert::ruleId))
                .toList();

        int riskScore = Math.min(99, alerts.stream().mapToInt(Alert::scoreContribution).sum());
        Typology typology = alerts.isEmpty()
                ? Typology.NO_SUSPICION
                : alerts.stream().anyMatch(alert -> alert.typology() == Typology.SMURFING_STRUCTURING)
                ? Typology.SMURFING_STRUCTURING
                : alerts.stream().anyMatch(alert -> alert.typology() == Typology.RAPID_LAYERING)
                ? Typology.RAPID_LAYERING
                : Typology.MULE_ACCOUNT;

        return new DetectionResult(alerts, riskScore, typology);
    }
}
