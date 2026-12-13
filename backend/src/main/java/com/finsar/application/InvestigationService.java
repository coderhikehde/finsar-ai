package com.finsar.application;

import com.finsar.application.detection.AccountContext;
import com.finsar.application.detection.DetectionEngine;
import com.finsar.application.detection.DetectionResult;
import com.finsar.application.mapper.AmlMapper;
import com.finsar.domain.Account;
import com.finsar.domain.SARReport;
import com.finsar.domain.Transaction;
import com.finsar.domain.enums.SarStatus;
import com.finsar.domain.enums.Typology;
import com.finsar.domain.investigation.InvestigationRun;
import com.finsar.infrastructure.ai.LlmSynthesisService;
import com.finsar.infrastructure.ai.NarrativeGroundingValidator;
import com.finsar.infrastructure.observability.AmlMetrics;
import com.finsar.api.dto.AmlDtos.AgentLogDto;
import com.finsar.api.dto.AmlDtos.EvidenceDto;
import com.finsar.api.dto.AmlDtos.GraphLinkDto;
import com.finsar.api.dto.AmlDtos.GraphNodeDto;
import com.finsar.api.dto.AmlDtos.InvestigationResultDto;
import com.finsar.api.dto.AmlDtos.KYCProfileDto;
import com.finsar.api.dto.AmlDtos.MoneyFlowGraphDto;
import com.finsar.api.dto.AmlDtos.RegulatoryClauseDto;
import com.finsar.api.dto.AmlDtos.VelocityMetricsDto;
import com.finsar.infrastructure.persistence.AccountRepository;
import com.finsar.infrastructure.persistence.InvestigationRunRepository;
import com.finsar.infrastructure.persistence.SARReportRepository;
import com.finsar.infrastructure.persistence.TransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.LocalDateTime;
import java.time.Year;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
public class InvestigationService {

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final SARReportRepository sarReportRepository;
    private final AMLInvestigationTools tools;
    private final DetectionEngine detectionEngine;
    private final LlmSynthesisService llmSynthesisService;
    private final NarrativeGroundingValidator groundingValidator;
    private final AgentStepRecorder stepRecorder;
    private final InvestigationRunRepository investigationRunRepository;
    private final AmlMetrics amlMetrics;

    public InvestigationService(AccountRepository accountRepository,
                                TransactionRepository transactionRepository,
                                SARReportRepository sarReportRepository,
                                AMLInvestigationTools tools,
                                DetectionEngine detectionEngine,
                                LlmSynthesisService llmSynthesisService,
                                NarrativeGroundingValidator groundingValidator,
                                AgentStepRecorder stepRecorder,
                                InvestigationRunRepository investigationRunRepository,
                                AmlMetrics amlMetrics) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.sarReportRepository = sarReportRepository;
        this.tools = tools;
        this.detectionEngine = detectionEngine;
        this.llmSynthesisService = llmSynthesisService;
        this.groundingValidator = groundingValidator;
        this.stepRecorder = stepRecorder;
        this.investigationRunRepository = investigationRunRepository;
        this.amlMetrics = amlMetrics;
    }

    @Transactional
    public InvestigationResultDto investigate(String accountNumber) {
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new IllegalArgumentException("Account not found: " + accountNumber));

        UUID investigationId = UUID.randomUUID();
        InvestigationRun run = investigationRunRepository.save(new InvestigationRun(investigationId, accountNumber));

        KYCProfileDto kyc = stepRecorder.record(
                investigationId,
                "getAccountKYCProfile",
                Map.of("accountNumber", accountNumber),
                () -> tools.getAccountKYCProfile(accountNumber)
        );
        var history = stepRecorder.record(
                investigationId,
                "getTransactionHistory",
                Map.of("accountNumber", accountNumber),
                () -> tools.getTransactionHistory(accountNumber)
        );
        VelocityMetricsDto metrics = stepRecorder.record(
                investigationId,
                "calculateVelocityMetrics",
                Map.of("accountNumber", accountNumber),
                () -> tools.calculateVelocityMetrics(accountNumber)
        );
        List<Transaction> burstTransactions = burstTransactions(accountNumber, metrics.windowMinutes());
        long detectionStarted = System.nanoTime();
        DetectionResult detection = detectionEngine.evaluate(new AccountContext(account, burstTransactions, metrics));
        amlMetrics.detectionDuration(detection.typology().name(), System.nanoTime() - detectionStarted);
        amlMetrics.alertsCreated(detection.typology().name(), detection.alerts().size());
        Typology typology = detection.typology();
        var graphAnalysis = stepRecorder.record(
                investigationId,
                "runGraphAnalysis",
                Map.of("accountNumber", accountNumber, "depth", 3),
                () -> tools.runGraphAnalysis(accountNumber)
        );
        List<RegulatoryClauseDto> regulations = stepRecorder.record(
                investigationId,
                "retrieveRegulations",
                Map.of("anomalyType", typology.name()),
                () -> tools.retrieveRegulations(typology.name())
        );
        var priorSars = stepRecorder.record(
                investigationId,
                "getPriorSars",
                Map.of("accountNumber", accountNumber),
                () -> tools.getPriorSars(accountNumber)
        );
        RegulatoryClauseDto primaryClause = regulations.get(0);
        int riskScore = detection.riskScore();
        EvidenceDto evidence = evidence(metrics);
        String fallbackNarrative = fallbackNarrative(account, kyc, metrics, typology, primaryClause);
        String prompt = llmPrompt(account, kyc, metrics, typology, primaryClause, evidence);
        LlmSynthesisService.SynthesisOutcome synthesis;
        try {
            synthesis = llmSynthesisService.synthesize(prompt, fallbackNarrative);
        } catch (RuntimeException exception) {
            synthesis = new LlmSynthesisService.SynthesisOutcome(fallbackNarrative, "DETERMINISTIC_FALLBACK");
        }
        String narrative = synthesis.narrative();
        String engineMode = synthesis.engineMode();
        if (!"DETERMINISTIC_FALLBACK".equals(engineMode)
                && !groundingValidator.isGrounded(narrative, AmlMapper.account(account), metrics, evidence, primaryClause)) {
            narrative = fallbackNarrative;
            engineMode = "GROUNDING_REJECTED_FALLBACK";
        }
        amlMetrics.llmOutcome(engineMode);

        long nextSequence = sarReportRepository.count() + 91;
        String referenceNumber = String.format("SAR-%d-%03d", Year.now().getValue(), nextSequence);
        String sqlEvidenceSummary = sqlEvidenceSummary(evidence);
        SARReport report = new SARReport(
                account.getId(),
                account.getAccountNumber(),
                referenceNumber,
                typology,
                riskScore,
                metrics.totalInflow(),
                metrics.totalOutflow(),
                BigDecimal.valueOf(metrics.incomeMultiple()).setScale(2, RoundingMode.HALF_UP),
                BigDecimal.valueOf(metrics.timeToOutflowMinutes()).setScale(2, RoundingMode.HALF_UP),
                BigDecimal.valueOf(metrics.retentionPercent()).setScale(2, RoundingMode.HALF_UP),
                metrics.structuredTransactionCount(),
                metrics.windowMinutes(),
                primaryClause.source() + " - " + primaryClause.section() + ": " + primaryClause.text(),
                sqlEvidenceSummary,
                narrative,
                SarStatus.DRAFT
        );
        SARReport saved = sarReportRepository.save(report);
        amlMetrics.investigationCompleted(typology.name(), riskScore);
        run.complete(typology.name(), riskScore, saved.getId());
        investigationRunRepository.save(run);

        List<AgentLogDto> logs = List.of(
                new AgentLogDto("00:01", "RULE_ENGINE",
                        "Velocity spike: " + inr(metrics.totalInflow()) + " inflow vs " + inr(metrics.declaredMonthlyIncome())
                                + " declared income (" + metrics.incomeMultiple() + "x ratio); "
                                + detection.alerts().size() + " detection alerts"),
                new AgentLogDto("00:02", "SPRING_AI_TOOL",
                        "Invoking getAccountKYCProfile(#" + accountNumber + "), calculateVelocityMetrics(), runGraphAnalysis(); "
                                + "history=" + history.size() + " txns, graphNodes=" + graphAnalysis.nodes().size()
                                + ", priorSARs=" + priorSars.size()),
                new AgentLogDto("00:03", "PGVECTOR_RAG",
                        "Matched " + primaryClause.source() + " " + primaryClause.section()
                                + " (Cosine Similarity: " + String.format(Locale.ROOT, "%.2f", primaryClause.similarity()) + ")"),
                new AgentLogDto("00:04", "SAR_GENERATOR",
                        "Generated statutory SAR Dossier #" + referenceNumber),
                new AgentLogDto("00:05", "LLM_SYNTHESIS",
                        "Narrative engine: " + engineMode
                                + ("DETERMINISTIC_FALLBACK".equals(engineMode)
                                ? " (no API key configured or provider unavailable)"
                                : "GROUNDING_REJECTED_FALLBACK".equals(engineMode)
                                ? " (ungrounded narrative rejected)"
                                : " (grounded OpenAI-compatible provider output)"))
        );

        return new InvestigationResultDto(
                "CASE-" + Year.now().getValue() + "-" + String.format("%03d", nextSequence),
                investigationId.toString(),
                accountNumber,
                AmlMapper.account(account),
                AmlMapper.sar(saved),
                metrics,
                evidence,
                regulations,
                logs,
                graph(account, typology, metrics.totalInflow(), burstTransactions),
                engineMode,
                LocalDateTime.now()
        );
    }

    private List<Transaction> burstTransactions(String accountNumber, int windowMinutes) {
        LocalDateTime windowStart = LocalDateTime.now().minusMinutes(windowMinutes);
        return transactionRepository
                .findByFromAccountOrToAccountOrderByTimestampAsc(accountNumber, accountNumber)
                .stream()
                .filter(txn -> !txn.getTimestamp().isBefore(windowStart))
                .toList();
    }

    private EvidenceDto evidence(VelocityMetricsDto metrics) {
        String query = """
                SELECT a.account_number, a.declared_monthly_income,
                       SUM(t.amount) FILTER (WHERE t.to_account = a.account_number) AS actual_inflow,
                       SUM(t.amount) FILTER (WHERE t.from_account = a.account_number) AS actual_outflow,
                       COUNT(*) FILTER (WHERE t.amount BETWEEN 45000 AND 49999) AS structured_count
                  FROM accounts a JOIN transactions t
                    ON a.account_number IN (t.from_account, t.to_account)
                 WHERE a.account_number = '%s'
                   AND t.txn_timestamp >= NOW() - INTERVAL '%d minutes'
                 GROUP BY a.account_number, a.declared_monthly_income;""".formatted(
                metrics.accountNumber(), metrics.windowMinutes());
        return new EvidenceDto(
                metrics.declaredMonthlyIncome(),
                metrics.totalInflow(),
                metrics.totalOutflow(),
                metrics.incomeMultiple(),
                metrics.structuredTransactionCount(),
                metrics.timeToOutflowMinutes(),
                metrics.retentionPercent(),
                metrics.transactionCount(),
                metrics.windowDescription(),
                query
        );
    }

    private String sqlEvidenceSummary(EvidenceDto evidence) {
        return "Audited burst window: declared monthly income " + inr(evidence.declaredMonthlyIncome())
                + "; actual inflow " + inr(evidence.actualInflow())
                + "; actual outflow " + inr(evidence.actualOutflow())
                + "; income multiple " + evidence.incomeMultiple() + "x"
                + "; structured credits " + evidence.structuredTransactionCount()
                + "; retention time " + evidence.retentionMinutes() + " minutes"
                + "; retained " + evidence.retentionPercent() + "%"
                + "; transactions " + evidence.transactionCount() + ".";
    }

    private String fallbackNarrative(Account account, KYCProfileDto kyc, VelocityMetricsDto metrics,
                                     Typology typology, RegulatoryClauseDto clause) {
        String typologyText = typology.name().replace('_', ' ');
        return "Suspicious Activity Report for FIU-IND. Account #" + account.getAccountNumber()
                + " is held by " + account.getHolderName() + " (" + account.getOccupation()
                + ") with declared monthly income of " + inr(account.getDeclaredMonthlyIncome())
                + ". During the " + metrics.windowMinutes() + "-minute monitoring burst, the account received "
                + inr(metrics.totalInflow()) + " across " + metrics.transactionCount()
                + " transactions, including " + metrics.structuredTransactionCount()
                + " credits between ₹45,000 and ₹49,999 totalling " + inr(metrics.structuredTotal())
                + ". Inflow was " + metrics.incomeMultiple() + "x declared monthly income. A consolidated outflow of "
                + inr(metrics.totalOutflow()) + " left the account " + metrics.timeToOutflowMinutes()
                + " minutes after the first credit, retaining " + metrics.retentionPercent()
                + "% of incoming funds. The activity is consistent with " + typologyText
                + " and is not commensurate with the customer's declared profile. "
                + "Primary regulatory nexus: " + clause.source() + " " + clause.section()
                + ". Recommended action: immediate account freeze, principal officer review, and filing with FIU-IND."
                ;
    }

    private String llmPrompt(Account account, KYCProfileDto kyc, VelocityMetricsDto metrics,
                             Typology typology, RegulatoryClauseDto clause, EvidenceDto evidence) {
        return """
                Draft a formal FIU-IND suspicious activity report narrative in 4-6 sentences.
                Use only these verified facts:
                Account: #%s Holder: %s Occupation: %s KYC note: %s
                Declared monthly income: %s
                Burst window: %d minutes
                Total inflow: %s Total outflow: %s
                Structured credits (45,000-49,999): %d totalling %s
                Income multiple: %sx
                Time to outflow: %s minutes
                Retention percent: %s
                Cross-border transactions: %d
                Typology: %s
                Legal nexus: %s %s - %s
                Evidence summary: %s
                """.formatted(
                account.getAccountNumber(),
                account.getHolderName(),
                account.getOccupation(),
                kyc.expectedProfileNote(),
                inr(account.getDeclaredMonthlyIncome()),
                metrics.windowMinutes(),
                inr(metrics.totalInflow()),
                inr(metrics.totalOutflow()),
                metrics.structuredTransactionCount(),
                inr(metrics.structuredTotal()),
                metrics.incomeMultiple(),
                metrics.timeToOutflowMinutes(),
                metrics.retentionPercent(),
                metrics.crossBorderTransactions(),
                typology.name(),
                clause.source(),
                clause.section(),
                clause.title(),
                evidence.sqlQuery()
        );
    }

    private MoneyFlowGraphDto graph(Account account, Typology typology, BigDecimal burstInflow,
                                    List<Transaction> transactions) {
        Map<String, GraphNodeDto> nodes = new LinkedHashMap<>();
        List<GraphLinkDto> links = new ArrayList<>();
        String risk = typology == Typology.SMURFING_STRUCTURING || typology == Typology.RAPID_LAYERING
                ? "CRITICAL"
                : "HIGH";

        nodes.put("ACC-" + account.getAccountNumber(), new GraphNodeDto(
                "ACC-" + account.getAccountNumber(),
                "Account #" + account.getAccountNumber() + " (" + account.getHolderName() + " - " + account.getOccupation() + ")",
                "MONITORED_ACCOUNT",
                burstInflow,
                risk
        ));

        for (Transaction txn : transactions) {
            if (account.getAccountNumber().equals(txn.getToAccount())) {
                String sourceId = "SRC-" + txn.getFromAccount();
                nodes.merge(sourceId, new GraphNodeDto(sourceId, txn.getFromAccount(), "EXTERNAL_SENDER",
                        txn.getAmount(), "HIGH"), this::mergeAmount);
                links.add(new GraphLinkDto(sourceId, "ACC-" + account.getAccountNumber(),
                        txn.getAmount(), txn.getChannel() + " " + inr(txn.getAmount())));
            } else if (account.getAccountNumber().equals(txn.getFromAccount())) {
                String targetId = "BEN-" + txn.getToAccount();
                nodes.merge(targetId, new GraphNodeDto(targetId, txn.getToAccount(), "BENEFICIARY",
                        txn.getAmount(), "CRITICAL"), this::mergeAmount);
                links.add(new GraphLinkDto("ACC-" + account.getAccountNumber(), targetId,
                        txn.getAmount(), txn.getChannel() + " " + inr(txn.getAmount())));
            }
        }
        return new MoneyFlowGraphDto(new ArrayList<>(nodes.values()), links);
    }

    private GraphNodeDto mergeAmount(GraphNodeDto existing, GraphNodeDto incoming) {
        return new GraphNodeDto(
                existing.id(),
                existing.label(),
                existing.type(),
                existing.amount().add(incoming.amount()),
                existing.risk()
        );
    }

    private String inr(BigDecimal amount) {
        NumberFormat format = NumberFormat.getCurrencyInstance(Locale.forLanguageTag("en-IN"));
        format.setMaximumFractionDigits(0);
        return format.format(amount).replace("INR", "₹").replace("Rs.", "₹").trim();
    }
}
