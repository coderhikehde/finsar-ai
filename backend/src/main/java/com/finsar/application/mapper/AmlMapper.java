package com.finsar.application.mapper;

import com.finsar.api.dto.AmlDtos.AlertDto;
import com.finsar.api.dto.AmlDtos.AccountDto;
import com.finsar.api.dto.AmlDtos.PageDto;
import com.finsar.api.dto.AmlDtos.SarListItemDto;
import com.finsar.api.dto.AmlDtos.SarReportDto;
import com.finsar.api.dto.AmlDtos.TransactionDto;
import com.finsar.domain.Account;
import com.finsar.domain.SARReport;
import com.finsar.domain.Transaction;
import com.finsar.domain.alert.AmlAlert;
import org.springframework.data.domain.Page;

public final class AmlMapper {

    private AmlMapper() {
    }

    public static AccountDto account(Account account) {
        return new AccountDto(
                account.getId(),
                account.getAccountNumber(),
                account.getHolderName(),
                account.getOccupation(),
                account.getDeclaredMonthlyIncome(),
                account.getCurrentBalance(),
                account.getRiskStatus().name(),
                account.getAccountType() == null ? null : account.getAccountType().name(),
                account.getPan(),
                account.getKycStatus() == null ? null : account.getKycStatus().name()
        );
    }

    public static TransactionDto transaction(Transaction transaction) {
        return new TransactionDto(
                transaction.getId(),
                transaction.getFromAccount(),
                transaction.getToAccount(),
                transaction.getAmount(),
                transaction.getTimestamp(),
                transaction.getChannel().name(),
                transaction.getFlagReason()
        );
    }

    public static SarReportDto sar(SARReport report) {
        return new SarReportDto(
                report.getId(),
                report.getReferenceNumber(),
                report.getAccountId(),
                report.getAccountNumber(),
                report.getTypology().name(),
                report.getRiskScore(),
                report.getCitedRbiClause(),
                report.getSqlEvidenceSummary(),
                report.getNarrativeReport(),
                report.getStatus().name(),
                report.getCreatedAt()
        );
    }

    public static SarListItemDto sarListItem(SARReport report) {
        return new SarListItemDto(
                report.getId(),
                report.getReferenceNumber(),
                report.getAccountNumber(),
                report.getTypology().name(),
                report.getRiskScore(),
                report.getStatus().name(),
                report.getCreatedBy(),
                report.getCreatedAt()
        );
    }

    public static AlertDto alert(AmlAlert alert) {
        return new AlertDto(
                alert.getId(),
                alert.getAccountNumber(),
                alert.getRuleId(),
                alert.getSeverity().name(),
                alert.getScoreContribution(),
                alert.getTitle(),
                alert.getEvidenceJson(),
                alert.getTypology().name(),
                alert.getStatus(),
                alert.getCreatedAt()
        );
    }

    public static <T> PageDto<T> page(Page<T> page) {
        return new PageDto<>(
                page.getContent(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.isFirst(),
                page.isLast()
        );
    }
}
