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
public class StructuringRule implements DetectionRule {

    public static final String RULE_ID = "STRUCT-001";

    private final DetectionProperties properties;

    public StructuringRule(DetectionProperties properties) {
        this.properties = properties;
    }

    @Override
    public String ruleId() {
        return RULE_ID;
    }

    @Override
    public List<Alert> evaluate(AccountContext context) {
        DetectionProperties.Structuring config = properties.structuring();
        if (context.metrics().structuredTransactionCount() < config.minCount()) {
            return List.of();
        }
        return List.of(new Alert(
                RULE_ID,
                Severity.CRITICAL,
                config.score(),
                "Repeated credits immediately below the ₹50,000 PAN threshold",
                Map.of(
                        "structuredCount", String.valueOf(context.metrics().structuredTransactionCount()),
                        "structuredTotal", context.metrics().structuredTotal().toPlainString(),
                        "lowerBound", config.lowerBound().toPlainString(),
                        "threshold", config.threshold().toPlainString(),
                        "windowMinutes", String.valueOf(properties.windowMinutes())
                ),
                Typology.SMURFING_STRUCTURING
        ));
    }
}
