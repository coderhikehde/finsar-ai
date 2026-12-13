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
public class CrossBorderRule implements DetectionRule {

    public static final String RULE_ID = "XBORDER-005";

    private final DetectionProperties properties;

    public CrossBorderRule(DetectionProperties properties) {
        this.properties = properties;
    }

    @Override
    public String ruleId() {
        return RULE_ID;
    }

    @Override
    public List<Alert> evaluate(AccountContext context) {
        DetectionProperties.CrossBorder config = properties.crossBorder();
        int count = context.metrics().crossBorderTransactions();
        if (count < config.minCount()) {
            return List.of();
        }
        boolean elevated = count >= config.elevatedMinCount();
        return List.of(new Alert(
                RULE_ID,
                elevated ? Severity.HIGH : Severity.MEDIUM,
                elevated ? config.elevatedScore() : config.baseScore(),
                "Cross-border or high-risk counterparty exposure detected",
                Map.of(
                        "crossBorderTransactions", String.valueOf(count),
                        "elevated", String.valueOf(elevated),
                        "elevatedMinCount", String.valueOf(config.elevatedMinCount())
                ),
                Typology.RAPID_LAYERING
        ));
    }
}
