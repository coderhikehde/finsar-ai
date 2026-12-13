package com.finsar.application;

import com.finsar.api.dto.AmlDtos.KYCProfileDto;
import com.finsar.api.dto.AmlDtos.RegulatoryClauseDto;
import com.finsar.api.dto.AmlDtos.SarReportDto;
import com.finsar.api.dto.AmlDtos.TransactionDto;
import com.finsar.api.dto.AmlDtos.VelocityMetricsDto;
import com.finsar.api.dto.GraphDtos.AccountGraphDto;
import com.finsar.application.graph.GraphService;
import com.finsar.application.mapper.AmlMapper;
import com.finsar.domain.Account;
import com.finsar.domain.Transaction;
import com.finsar.domain.enums.Channel;
import com.finsar.infrastructure.config.DetectionProperties;
import com.finsar.infrastructure.persistence.AccountRepository;
import com.finsar.infrastructure.persistence.SARReportRepository;
import com.finsar.infrastructure.persistence.TransactionRepository;
import com.finsar.infrastructure.rag.RegulatoryKnowledgeBase;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Deterministic Spring AI tool surface. Each method is a pure, auditable database
 * query so an LLM can call it without inventing financial facts.
 */
@Service
public class AMLInvestigationTools {

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final SARReportRepository sarReportRepository;
    private final RegulatoryKnowledgeBase knowledgeBase;
    private final DetectionProperties detectionProperties;
    private final GraphService graphService;

    public AMLInvestigationTools(AccountRepository accountRepository,
                                 TransactionRepository transactionRepository,
                                 SARReportRepository sarReportRepository,
                                 RegulatoryKnowledgeBase knowledgeBase,
                                 DetectionProperties detectionProperties,
                                 GraphService graphService) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.sarReportRepository = sarReportRepository;
        this.knowledgeBase = knowledgeBase;
        this.detectionProperties = detectionProperties;
        this.graphService = graphService;
    }

    @Tool(description = "Fetch the KYC profile, declared income, occupation and current risk status for an account number.")
    @Cacheable(value = "kyc", key = "#accountNumber")
    @Transactional(readOnly = true)
    public KYCProfileDto getAccountKYCProfile(String accountNumber) {
        Account account = requireAccount(accountNumber);
        String note = switch (account.getOccupation().toLowerCase(Locale.ROOT)) {
            case "college student", "student" -> "Student profile: low declared income; any high-value burst requires enhanced due diligence.";
            case "shell corp", "shell company" -> "Corporate shell profile: verify beneficial ownership and cross-border purpose.";
            default -> "Profile appears consistent with declared occupation; validate against transaction turnover.";
        };
        return new KYCProfileDto(
                account.getAccountNumber(),
                account.getHolderName(),
                account.getOccupation(),
                account.getDeclaredMonthlyIncome(),
                account.getCurrentBalance(),
                account.getRiskStatus().name(),
                note
        );
    }

    @Tool(description = "Return the most recent transaction history for an account.")
    @Transactional(readOnly = true)
    public List<TransactionDto> getTransactionHistory(String accountNumber) {
        requireAccount(accountNumber);
        return transactionRepository
                .findByFromAccountOrToAccountOrderByTimestampAsc(accountNumber, accountNumber)
                .stream()
                .sorted(Comparator.comparing(Transaction::getTimestamp).reversed())
                .limit(50)
                .map(AmlMapper::transaction)
                .toList();
    }

    @Tool(description = "Analyse the account-to-account graph around an account, including hubs, cycles and mule rings.")
    @Transactional(readOnly = true)
    public AccountGraphDto runGraphAnalysis(String accountNumber) {
        return graphService.accountGraph(accountNumber, 3);
    }

    @Tool(description = "Return prior SAR reports for the account, newest first.")
    @Transactional(readOnly = true)
    public List<SarReportDto> getPriorSars(String accountNumber) {
        Account account = requireAccount(accountNumber);
        return sarReportRepository.findByAccountIdOrderByIdDesc(account.getId())
                .stream()
                .map(AmlMapper::sar)
                .toList();
    }

    @Tool(description = "Calculate velocity, structuring, retention and income-mismatch metrics for an account.")
    public VelocityMetricsDto calculateVelocityMetrics(String accountNumber) {
        return calculateVelocityAndStructuringMetrics(accountNumber);
    }

    @Tool(description = "Calculate structuring count, inflow-to-declared-income multiple, retention time and cross-border velocity for an account.")
    @Transactional(readOnly = true)
    public VelocityMetricsDto calculateVelocityAndStructuringMetrics(String accountNumber) {
        Account account = requireAccount(accountNumber);
        LocalDateTime now = LocalDateTime.now();
        int windowMinutes = detectionProperties.windowMinutes();
        LocalDateTime windowStart = now.minusMinutes(windowMinutes);

        List<Transaction> window = transactionRepository
                .findBurstTransactions(accountNumber, windowStart)
                .stream()
                .filter(txn -> !txn.getTimestamp().isAfter(now.plusSeconds(2)))
                .toList();

        List<Transaction> inflows = window.stream()
                .filter(txn -> accountNumber.equals(txn.getToAccount()))
                .toList();
        List<Transaction> outflows = window.stream()
                .filter(txn -> accountNumber.equals(txn.getFromAccount()))
                .toList();

        List<Transaction> structured = inflows.stream()
                .filter(txn -> txn.getAmount().compareTo(new BigDecimal("45000")) >= 0
                        && txn.getAmount().compareTo(new BigDecimal("50000")) < 0)
                .toList();

        BigDecimal structuredTotal = structured.stream()
                .map(Transaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalInflow = inflows.stream()
                .map(Transaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalOutflow = outflows.stream()
                .map(Transaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        double incomeMultiple = account.getDeclaredMonthlyIncome().compareTo(BigDecimal.ZERO) > 0
                ? round(totalInflow.doubleValue() / account.getDeclaredMonthlyIncome().doubleValue(), 2)
                : 0.0;
        double retentionPercent = totalInflow.compareTo(BigDecimal.ZERO) > 0
                ? round(totalOutflow.doubleValue() / totalInflow.doubleValue() * 100.0, 2)
                : 0.0;

        Set<String> counterparties = new HashSet<>();
        inflows.forEach(txn -> counterparties.add(txn.getFromAccount()));
        outflows.forEach(txn -> counterparties.add(txn.getToAccount()));

        int crossBorder = (int) window.stream()
                .filter(txn -> txn.getChannel() == Channel.SWIFT
                        || containsHighRiskCounterparty(txn.getFromAccount())
                        || containsHighRiskCounterparty(txn.getToAccount()))
                .count();

        return new VelocityMetricsDto(
                accountNumber,
                window.size(),
                structured.size(),
                structuredTotal,
                totalInflow,
                totalOutflow,
                account.getDeclaredMonthlyIncome(),
                incomeMultiple,
                timeToOutflowMinutes(inflows, outflows),
                retentionPercent,
                counterparties.size(),
                crossBorder,
                windowMinutes,
                "Rolling " + windowMinutes + "-minute burst window ending "
                        + now.format(DateTimeFormatter.ofPattern("HH:mm:ss"))
        );
    }

    @Tool(description = "Semantic RAG lookup over the RBI Master Direction and FATF corpus for an anomaly type.")
    public List<RegulatoryClauseDto> retrieveRelevantRbiRegulations(String anomalyType) {
        return knowledgeBase.search(anomalyType, 3);
    }

    @Tool(description = "Retrieve the most relevant RBI, PMLA or FATF regulatory clauses for an anomaly type.")
    public List<RegulatoryClauseDto> retrieveRegulations(String anomalyType) {
        return retrieveRelevantRbiRegulations(anomalyType);
    }

    private Account requireAccount(String accountNumber) {
        return accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new IllegalArgumentException("Account not found: " + accountNumber));
    }

    private double timeToOutflowMinutes(List<Transaction> inflows, List<Transaction> outflows) {
        if (inflows.isEmpty() || outflows.isEmpty()) {
            return 0.0;
        }
        Transaction firstLargeOutflow = outflows.stream()
                .filter(txn -> txn.getAmount().compareTo(new BigDecimal("100000")) >= 0)
                .min(Comparator.comparing(Transaction::getTimestamp))
                .orElse(outflows.get(0));
        Transaction earliestInflow = inflows.stream()
                .filter(txn -> !txn.getTimestamp().isAfter(firstLargeOutflow.getTimestamp()))
                .min(Comparator.comparing(Transaction::getTimestamp))
                .orElse(null);
        if (earliestInflow == null) {
            return 0.0;
        }
        return round(Duration.between(earliestInflow.getTimestamp(), firstLargeOutflow.getTimestamp()).toSeconds() / 60.0, 1);
    }

    private boolean containsHighRiskCounterparty(String value) {
        if (value == null) {
            return false;
        }
        String normalized = value.toUpperCase(Locale.ROOT);
        return normalized.contains("OFFSHORE") || normalized.contains("SHELL")
                || normalized.contains("BVI") || normalized.contains("CYPRUS")
                || normalized.contains("HK-") || normalized.contains("DXB")
                || normalized.contains("NOMINEE");
    }

    private double round(double value, int scale) {
        return BigDecimal.valueOf(value).setScale(scale, RoundingMode.HALF_UP).doubleValue();
    }
}
