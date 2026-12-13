package com.finsar.infrastructure.ai;

import com.finsar.api.dto.AmlDtos.AccountDto;
import com.finsar.api.dto.AmlDtos.EvidenceDto;
import com.finsar.api.dto.AmlDtos.RegulatoryClauseDto;
import com.finsar.api.dto.AmlDtos.VelocityMetricsDto;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class NarrativeGroundingValidator {

    private static final Pattern MONEY = Pattern.compile("(?:₹|Rs\\.?|INR)\\s?([0-9][0-9,]*(?:\\.[0-9]+)?)");
    private static final Pattern ACCOUNT_MENTION = Pattern.compile("#(\\d{5})");
    private static final Pattern DATE = Pattern.compile("\\b(?:\\d{4}-\\d{2}-\\d{2}|\\d{2}/\\d{2}/\\d{4})\\b");
    private static final Pattern NUMBER = Pattern.compile("\\d[\\d,]*(?:\\.\\d+)?");

    public boolean isGrounded(String narrative,
                             AccountDto account,
                             VelocityMetricsDto metrics,
                             EvidenceDto evidence,
                             RegulatoryClauseDto clause) {
        if (narrative == null || narrative.isBlank()) {
            return false;
        }
        String evidenceText = evidenceText(account, metrics, evidence, clause);
        Set<BigDecimal> knownNumbers = new HashSet<>();
        Matcher numberMatcher = NUMBER.matcher(evidenceText);
        while (numberMatcher.find()) {
            knownNumbers.add(new BigDecimal(numberMatcher.group().replace(",", "")));
        }

        Matcher moneyMatcher = MONEY.matcher(narrative);
        while (moneyMatcher.find()) {
            BigDecimal amount = new BigDecimal(moneyMatcher.group(1).replace(",", ""));
            boolean known = knownNumbers.stream().anyMatch(candidate -> candidate.compareTo(amount) == 0);
            if (!known) {
                return false;
            }
        }

        Matcher accountMatcher = ACCOUNT_MENTION.matcher(narrative);
        while (accountMatcher.find()) {
            if (!account.accountNumber().equals(accountMatcher.group(1))) {
                return false;
            }
        }

        Set<String> knownDates = new HashSet<>();
        knownDates.add(LocalDate.now().toString());
        Matcher evidenceDateMatcher = DATE.matcher(evidenceText);
        while (evidenceDateMatcher.find()) {
            knownDates.add(evidenceDateMatcher.group());
        }
        Matcher dateMatcher = DATE.matcher(narrative);
        while (dateMatcher.find()) {
            if (!knownDates.contains(dateMatcher.group())) {
                return false;
            }
        }
        return true;
    }

    private String evidenceText(AccountDto account,
                                VelocityMetricsDto metrics,
                                EvidenceDto evidence,
                                RegulatoryClauseDto clause) {
        return String.join(" ",
                account.accountNumber(),
                account.holderName(),
                account.occupation(),
                account.declaredMonthlyIncome().toPlainString(),
                account.currentBalance().toPlainString(),
                String.valueOf(metrics.transactionCount()),
                String.valueOf(metrics.structuredTransactionCount()),
                metrics.structuredTotal().toPlainString(),
                metrics.totalInflow().toPlainString(),
                metrics.totalOutflow().toPlainString(),
                String.valueOf(metrics.incomeMultiple()),
                String.valueOf(metrics.timeToOutflowMinutes()),
                String.valueOf(metrics.retentionPercent()),
                String.valueOf(metrics.uniqueCounterparties()),
                String.valueOf(metrics.crossBorderTransactions()),
                String.valueOf(metrics.windowMinutes()),
                evidence.actualInflow().toPlainString(),
                evidence.actualOutflow().toPlainString(),
                String.valueOf(evidence.structuredTransactionCount()),
                String.valueOf(evidence.retentionMinutes()),
                String.valueOf(evidence.retentionPercent()),
                "45000",
                "49999",
                "50000",
                clause.text(),
                LocalDate.now().toString()
        );
    }
}
