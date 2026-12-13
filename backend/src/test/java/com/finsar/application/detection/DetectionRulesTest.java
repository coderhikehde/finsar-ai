package com.finsar.application.detection;

import com.finsar.api.dto.AmlDtos.VelocityMetricsDto;
import com.finsar.application.detection.rules.CrossBorderRule;
import com.finsar.application.detection.rules.IncomeMismatchRule;
import com.finsar.application.detection.rules.LayeringRule;
import com.finsar.application.detection.rules.RapidPassThroughRule;
import com.finsar.application.detection.rules.StructuringRule;
import com.finsar.domain.Account;
import com.finsar.domain.Transaction;
import com.finsar.domain.detection.Alert;
import com.finsar.domain.enums.Channel;
import com.finsar.domain.enums.RiskStatus;
import com.finsar.domain.enums.Typology;
import com.finsar.infrastructure.config.DetectionProperties;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class DetectionRulesTest {

    private final DetectionProperties properties = new DetectionProperties(
            10,
            new DetectionProperties.Structuring(new BigDecimal("45000"), new BigDecimal("50000"), 3, 45),
            new DetectionProperties.RapidPassThrough(90, 15, 20),
            new DetectionProperties.Layering(5, 3, 2, 30, 10),
            new DetectionProperties.IncomeMismatch(5, 25),
            new DetectionProperties.CrossBorder(1, 6, 3, 12)
    );

    private final Account account = new Account(
            "10294", "Aarav Sharma", "College Student",
            new BigDecimal("5000.00"), new BigDecimal("2100.00"), RiskStatus.NORMAL
    );

    @Test
    void structuringRuleFiresOnlyAtMinimumCount() {
        StructuringRule rule = new StructuringRule(properties);
        assertEquals(0, rule.evaluate(context(metrics(2, "247500", "247500", "245000", 49.5, 6, 98.99, 6, 1))).size());
        assertEquals(1, rule.evaluate(context(metrics(3, "148500", "148500", "140000", 29.7, 6, 94.3, 4, 1))).size());
    }

    @Test
    void rapidPassThroughRespectsRetentionBoundary() {
        RapidPassThroughRule rule = new RapidPassThroughRule(properties);
        assertEquals(1, rule.evaluate(context(metrics(0, "0", "100000", "91000", 20, 15, 90, 3, 0))).size());
        assertEquals(0, rule.evaluate(context(metrics(0, "0", "100000", "89999", 20, 15, 89.99, 3, 0))).size());
    }

    @Test
    void layeringRuleNeedsFanInFanOutAndCounterparties() {
        LayeringRule rule = new LayeringRule(properties);
        List<Transaction> window = List.of(
                txn("SRC-1", "10294", "50000"),
                txn("SRC-2", "10294", "50000"),
                txn("SRC-3", "10294", "50000"),
                txn("10294", "BEN-1", "70000"),
                txn("10294", "BEN-2", "70000")
        );
        assertEquals(1, rule.evaluate(new AccountContext(account, window,
                metrics(0, "0", "150000", "140000", 30, 5, 93, 5, 0))).size());
        assertEquals(0, rule.evaluate(new AccountContext(account, window,
                metrics(0, "0", "150000", "140000", 30, 5, 93, 4, 0))).size());
    }

    @Test
    void incomeMismatchUsesConfiguredMultiple() {
        IncomeMismatchRule rule = new IncomeMismatchRule(properties);
        assertEquals(1, rule.evaluate(context(metrics(0, "0", "25000", "0", 5.0, 0, 0, 1, 0))).size());
        assertEquals(0, rule.evaluate(context(metrics(0, "0", "24950", "0", 4.99, 0, 0, 1, 0))).size());
    }

    @Test
    void crossBorderContributionElevatesWithVolume() {
        CrossBorderRule rule = new CrossBorderRule(properties);
        Alert base = rule.evaluate(context(metrics(0, "0", "0", "0", 0, 0, 0, 1, 1))).get(0);
        Alert elevated = rule.evaluate(context(metrics(0, "0", "0", "0", 0, 0, 0, 1, 3))).get(0);
        assertEquals(6, base.scoreContribution());
        assertEquals(12, elevated.scoreContribution());
    }

    @Test
    void engineReturnsNoSuspicionWhenNoRuleFires() {
        DetectionEngine engine = new DetectionEngine(List.of(
                new StructuringRule(properties),
                new RapidPassThroughRule(properties),
                new LayeringRule(properties),
                new IncomeMismatchRule(properties),
                new CrossBorderRule(properties)
        ));
        DetectionResult result = engine.evaluate(new AccountContext(account, List.of(),
                metrics(0, "0", "0", "0", 0, 0, 0, 1, 0)));

        assertEquals(0, result.riskScore());
        assertEquals(Typology.NO_SUSPICION, result.typology());
        assertTrue(result.alerts().isEmpty());
    }

    @Test
    void engineAggregatesSmurfingToNinetySix() {
        DetectionEngine engine = new DetectionEngine(List.of(
                new StructuringRule(properties),
                new RapidPassThroughRule(properties),
                new LayeringRule(properties),
                new IncomeMismatchRule(properties),
                new CrossBorderRule(properties)
        ));
        List<Transaction> window = List.of(
                txn("M1", "10294", "49500"),
                txn("M2", "10294", "49500"),
                txn("M3", "10294", "49500"),
                txn("M4", "10294", "49500"),
                txn("M5", "10294", "49500"),
                txn("10294", "OFFSHORE", "245000")
        );
        DetectionResult result = engine.evaluate(new AccountContext(account, window,
                metrics(5, "247500", "247500", "245000", 49.5, 6, 98.99, 6, 1)));

        assertEquals(96, result.riskScore());
        assertEquals(Typology.SMURFING_STRUCTURING, result.typology());
        assertEquals(4, result.alerts().size());
        assertTrue(result.alerts().stream().anyMatch(alert -> alert.ruleId().equals("STRUCT-001")));
    }

    private AccountContext context(VelocityMetricsDto metrics) {
        return new AccountContext(account, List.of(), metrics);
    }

    private VelocityMetricsDto metrics(int structuredCount, String structuredTotal, String inflow,
                                       String outflow, double multiple, double timeToOutflow,
                                       double retention, int uniqueCounterparties, int crossBorder) {
        return new VelocityMetricsDto(
                "10294",
                7,
                structuredCount,
                new BigDecimal(structuredTotal),
                new BigDecimal(inflow),
                new BigDecimal(outflow),
                new BigDecimal("5000.00"),
                multiple,
                timeToOutflow,
                retention,
                uniqueCounterparties,
                crossBorder,
                10,
                "test window"
        );
    }

    private Transaction txn(String from, String to, String amount) {
        return new Transaction(from, to, new BigDecimal(amount).setScale(2),
                LocalDateTime.now().minusMinutes(1), Channel.UPI, null);
    }
}
