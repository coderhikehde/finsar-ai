package com.finsar.application;

import com.finsar.api.dto.AmlDtos.VelocityMetricsDto;
import com.finsar.application.graph.GraphService;
import com.finsar.domain.Account;
import com.finsar.domain.Transaction;
import com.finsar.domain.enums.Channel;
import com.finsar.domain.enums.RiskStatus;
import com.finsar.infrastructure.config.DetectionProperties;
import com.finsar.infrastructure.persistence.AccountRepository;
import com.finsar.infrastructure.persistence.SARReportRepository;
import com.finsar.infrastructure.persistence.TransactionRepository;
import com.finsar.infrastructure.rag.RegulatoryKnowledgeBase;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AMLInvestigationToolsTest {

    @Test
    void structuredCreditsExcludeFiftyThousandAndBelowFortyFiveThousand() {
        AccountRepository accounts = mock(AccountRepository.class);
        TransactionRepository transactions = mock(TransactionRepository.class);
        SARReportRepository sars = mock(SARReportRepository.class);
        RegulatoryKnowledgeBase knowledgeBase = mock(RegulatoryKnowledgeBase.class);
        GraphService graphService = mock(GraphService.class);
        DetectionProperties properties = new DetectionProperties(
                10,
                new DetectionProperties.Structuring(new BigDecimal("45000"), new BigDecimal("50000"), 3, 45),
                new DetectionProperties.RapidPassThrough(90, 15, 20),
                new DetectionProperties.Layering(5, 3, 2, 30, 10),
                new DetectionProperties.IncomeMismatch(5, 25),
                new DetectionProperties.CrossBorder(1, 6, 3, 12)
        );
        Account account = new Account("10294", "Aarav Sharma", "College Student",
                new BigDecimal("5000.00"), new BigDecimal("2100.00"), RiskStatus.NORMAL);
        when(accounts.findByAccountNumber("10294")).thenReturn(Optional.of(account));

        LocalDateTime timestamp = LocalDateTime.now().minusMinutes(1);
        when(transactions.findBurstTransactions(eq("10294"), any(LocalDateTime.class)))
                .thenReturn(List.of(
                        txn("M1", "44999", timestamp),
                        txn("M2", "45000", timestamp),
                        txn("M3", "49999", timestamp),
                        txn("M4", "50000", timestamp)
                ));

        AMLInvestigationTools tools = new AMLInvestigationTools(
                accounts, transactions, sars, knowledgeBase, properties, graphService
        );
        VelocityMetricsDto metrics = tools.calculateVelocityAndStructuringMetrics("10294");

        assertEquals(2, metrics.structuredTransactionCount());
        assertEquals(new BigDecimal("94999.00"), metrics.structuredTotal());
    }

    private Transaction txn(String from, String amount, LocalDateTime timestamp) {
        return new Transaction(from, "10294", new BigDecimal(amount).setScale(2),
                timestamp, Channel.UPI, null);
    }
}
