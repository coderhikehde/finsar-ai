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
public class IncomeMismatchRule implements DetectionRule {

    public static final String RULE_ID = "INCOME-004";

    private final DetectionProperties properties;

    public IncomeMismatchRule(DetectionProperties properties) {
        this.properties = properties;
    }

    @Override
    public String ruleId() {
        return RULE_ID;
    }

    @Override
    public List<Alert> evaluate(AccountContext context) {
        DetectionProperties.IncomeMismatch config = properties.incomeMismatch();
        if (context.metrics().incomeMultiple() < config.multipleThreshold()) {
            return List.of();
        }
        Typology typology = context.metrics().structuredTransactionCount() > 0
                ? Typology.SMURFING_STRUCTURING
                : Typology.MULE_ACCOUNT;
        return List.of(new Alert(
                RULE_ID,
                Severity.HIGH,
                config.score(),
                "Transaction inflow materially exceeds declared income",
                Map.of(
                        "incomeMultiple", String.valueOf(context.metrics().incomeMultiple()),
                        "declaredMonthlyIncome", context.metrics().declaredMonthlyIncome().toPlainString(),
                        "actualInflow", context.metrics().totalInflow().toPlainString(),
                        "thresholdMultiple", String.valueOf(config.multipleThreshold())
                ),
                typology
        ));
    }
}
