package com.finsar.api.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class AmlDtos {

    private AmlDtos() {
    }

    public record AccountDto(
            Long id,
            String accountNumber,
            String holderName,
            String occupation,
            BigDecimal declaredMonthlyIncome,
            BigDecimal currentBalance,
            String riskStatus,
            String accountType,
            String pan,
            String kycStatus
    ) {
    }

    public record TransactionDto(
            Long id,
            String fromAccount,
            String toAccount,
            BigDecimal amount,
            LocalDateTime timestamp,
            String channel,
            String flagReason
    ) {
    }

    public record SystemStatusDto(
            String engine,
            String virtualThreads,
            String rag,
            String rbiIndex,
            String llmMode
    ) {
    }

    public record AccountFeedDto(
            List<AccountDto> accounts,
            List<TransactionDto> recentTransactions,
            SystemStatusDto systemStatus
    ) {
    }

    public record SimulationResultDto(
            String scenario,
            String message,
            AccountDto account,
            List<TransactionDto> injectedTransactions
    ) {
    }

    public record KYCProfileDto(
            String accountNumber,
            String holderName,
            String occupation,
            BigDecimal declaredMonthlyIncome,
            BigDecimal currentBalance,
            String riskStatus,
            String expectedProfileNote
    ) {
    }

    public record VelocityMetricsDto(
            String accountNumber,
            int transactionCount,
            int structuredTransactionCount,
            BigDecimal structuredTotal,
            BigDecimal totalInflow,
            BigDecimal totalOutflow,
            BigDecimal declaredMonthlyIncome,
            double incomeMultiple,
            double timeToOutflowMinutes,
            double retentionPercent,
            int uniqueCounterparties,
            int crossBorderTransactions,
            int windowMinutes,
            String windowDescription
    ) {
    }

    public record RegulatoryClauseDto(
            String id,
            String source,
            String section,
            String title,
            String text,
            double similarity
    ) {
    }

    public record AgentLogDto(
            String timestamp,
            String tag,
            String message
    ) {
    }

    public record GraphNodeDto(
            String id,
            String label,
            String type,
            BigDecimal amount,
            String risk
    ) {
    }

    public record GraphLinkDto(
            String source,
            String target,
            BigDecimal amount,
            String label
    ) {
    }

    public record MoneyFlowGraphDto(
            List<GraphNodeDto> nodes,
            List<GraphLinkDto> links
    ) {
    }

    public record EvidenceDto(
            BigDecimal declaredMonthlyIncome,
            BigDecimal actualInflow,
            BigDecimal actualOutflow,
            double incomeMultiple,
            int structuredTransactionCount,
            double retentionMinutes,
            double retentionPercent,
            int transactionCount,
            String auditedWindow,
            String sqlQuery
    ) {
    }

    public record SarReportDto(
            Long id,
            String referenceNumber,
            Long accountId,
            String accountNumber,
            String typology,
            int riskScore,
            String citedRbiClause,
            String sqlEvidenceSummary,
            String narrativeReport,
            String status,
            LocalDateTime createdAt
    ) {
    }

    public record InvestigationResultDto(
            String caseId,
            String investigationId,
            String accountNumber,
            AccountDto account,
            SarReportDto sarReport,
            VelocityMetricsDto metrics,
            EvidenceDto evidence,
            List<RegulatoryClauseDto> matchedRegulations,
            List<AgentLogDto> agentExecutionLogs,
            MoneyFlowGraphDto moneyFlowGraph,
            String engineMode,
            LocalDateTime generatedAt
    ) {
    }

    public record FreezeResultDto(
            AccountDto account,
            String sarStatus,
            String message
    ) {
    }

    public record InvestigationStepDto(
            int stepNumber,
            String toolName,
            String argumentsJson,
            String resultHash,
            String resultSummary,
            int estimatedTokens,
            long latencyMs,
            String status,
            LocalDateTime timestamp
    ) {
    }

    public record InvestigationStreamCompleteDto(
            String investigationId,
            String status,
            String typology,
            Integer riskScore,
            Long sarReportId
    ) {
    }

    public record AlertDto(
            Long id,
            String accountNumber,
            String ruleId,
            String severity,
            int scoreContribution,
            String title,
            String evidenceJson,
            String typology,
            String status,
            LocalDateTime createdAt
    ) {
    }

    public record SarListItemDto(
            Long id,
            String referenceNumber,
            String accountNumber,
            String typology,
            int riskScore,
            String status,
            String createdBy,
            LocalDateTime createdAt
    ) {
    }

    public record RegulationDocumentDto(
            String chunkId,
            String source,
            String section,
            String version,
            LocalDate effectiveDate,
            String title,
            String content
    ) {
    }

    public record PageDto<T>(
            List<T> content,
            int page,
            int size,
            long totalElements,
            int totalPages,
            boolean first,
            boolean last
    ) {
    }
}
