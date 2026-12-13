package com.finsar.application.detection.rules;

import com.finsar.application.detection.AccountContext;
import com.finsar.application.detection.DetectionRule;
import com.finsar.domain.detection.Alert;
import com.finsar.domain.detection.Severity;
import com.finsar.domain.enums.Typology;
import com.finsar.infrastructure.config.DetectionProperties;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
public class RapidPassThroughRule implements DetectionRule {

    public static final String RULE_ID = "PASS-002";

    private final DetectionProperties properties;

    public RapidPassThroughRule(DetectionProperties properties) {
        this.properties = properties;
    }

    @Override
    public String ruleId() {
        return RULE_ID;
    }

    @Override
    public List<Alert> evaluate(AccountContext context) {
        DetectionProperties.RapidPassThrough config = properties.rapidPassThrough();
        boolean triggered = context.metrics().totalInflow().signum() > 0
                && context.metrics().retentionPercent() >= config.minRetentionPercent()
                && context.metrics().timeToOutflowMinutes() > 0
                && context.metrics().timeToOutflowMinutes() <= config.maxMinutes();
        if (!triggered) {
            return List.of();
        }
        return List.of(new Alert(
                RULE_ID,
                Severity.HIGH,
                config.score(),
                "Rapid pass-through: most incoming funds exit almost immediately",
                Map.of(
                        "retentionPercent", String.valueOf(context.metrics().retentionPercent()),
                        "timeToOutflowMinutes", String.valueOf(context.metrics().timeToOutflowMinutes()),
                        "maxMinutes", String.valueOf(config.maxMinutes()),
                        "minRetentionPercent", String.valueOf(config.minRetentionPercent())
                ),
                Typology.MULE_ACCOUNT
        ));
    }
}
