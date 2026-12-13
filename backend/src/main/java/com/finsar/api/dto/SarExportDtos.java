package com.finsar.api.dto;

import java.math.BigDecimal;
import java.util.List;

public final class SarExportDtos {

    private SarExportDtos() {
    }

    public record SarExportDto(
            String reportReference,
            String generatedAt,
            String documentHash,
            ReportingEntity reportingEntity,
            Subject subject,
            String typology,
            int riskScore,
            TransactionDetails transactionDetails,
            List<String> regulatoryReferences,
            String groundsOfSuspicion,
            String narrative,
            String analystSignOff
    ) {
    }

    public record ReportingEntity(
            String name,
            String address,
            String principalOfficer,
            String regulatoryId
    ) {
    }

    public record Subject(
            Long accountId,
            String accountNumber,
            String holderName,
            String occupation,
            BigDecimal declaredMonthlyIncome,
            BigDecimal currentBalance,
            String riskStatus
    ) {
    }

    public record TransactionDetails(
            BigDecimal actualInflow,
            BigDecimal actualOutflow,
            BigDecimal incomeMultiple,
            int structuredCredits,
            BigDecimal retentionMinutes,
            BigDecimal retentionPercent,
            int windowMinutes,
            String auditedSummary
    ) {
    }

    public record SarExportCore(
            String reportReference,
            ReportingEntity reportingEntity,
            Subject subject,
            String typology,
            int riskScore,
            TransactionDetails transactionDetails,
            List<String> regulatoryReferences,
            String groundsOfSuspicion,
            String narrative,
            String analystSignOff
    ) {
    }
}
