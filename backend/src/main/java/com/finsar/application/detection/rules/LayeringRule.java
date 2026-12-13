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
public class LayeringRule implements DetectionRule {

    public static final String RULE_ID = "LAYER-003";

    private final DetectionProperties properties;

    public LayeringRule(DetectionProperties properties) {
        this.properties = properties;
    }

    @Override
    public String ruleId() {
        return RULE_ID;
    }

    @Override
    public List<Alert> evaluate(AccountContext context) {
        DetectionProperties.Layering config = properties.layering();
        int inflows = (int) context.windowTransactions().stream()
                .filter(txn -> context.account().getAccountNumber().equals(txn.getToAccount()))
                .count();
        int outflows = (int) context.windowTransactions().stream()
                .filter(txn -> context.account().getAccountNumber().equals(txn.getFromAccount()))
                .count();
        if (inflows < config.minInflows()
                || outflows < config.minOutflows()
                || context.metrics().uniqueCounterparties() < config.minCounterparties()) {
            return List.of();
        }
        int bonus = Math.min(
                config.maxBonus(),
                Math.max(0, context.metrics().uniqueCounterparties() - config.minCounterparties()) * 2
        );
        return List.of(new Alert(
                RULE_ID,
                Severity.CRITICAL,
                config.baseScore() + bonus,
                "Fan-in / fan-out layering across multiple counterparties",
                Map.of(
                        "inflows", String.valueOf(inflows),
                        "outflows", String.valueOf(outflows),
                        "uniqueCounterparties", String.valueOf(context.metrics().uniqueCounterparties()),
                        "bonus", String.valueOf(bonus)
                ),
                Typology.RAPID_LAYERING
        ));
    }
}
