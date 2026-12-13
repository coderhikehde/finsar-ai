package com.finsar.application;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.finsar.api.dto.SarExportDtos.SarExportDto;
import com.finsar.domain.Account;
import com.finsar.domain.SARReport;
import com.finsar.domain.enums.RiskStatus;
import com.finsar.domain.enums.SarStatus;
import com.finsar.domain.enums.Typology;
import com.finsar.infrastructure.persistence.AccountRepository;
import com.finsar.infrastructure.persistence.SARReportRepository;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class SarExportServiceTest {

    @Test
    void jsonExportHasDeterministicHashAndStructuredEvidence() {
        SARReportRepository sarRepository = mock(SARReportRepository.class);
        AccountRepository accountRepository = mock(AccountRepository.class);
        SARReport sar = sar(8L);
        Account account = new Account(
                "10294", "Aarav Sharma", "College Student",
                new BigDecimal("5000.00"), new BigDecimal("4600.00"), RiskStatus.FROZEN
        );
        when(sarRepository.findById(8L)).thenReturn(Optional.of(sar));
        when(accountRepository.findById(1L)).thenReturn(Optional.of(account));
        SarExportService service = new SarExportService(sarRepository, accountRepository, new ObjectMapper());

        SarExportDto first = service.exportJson(8L);
        SarExportDto second = service.exportJson(8L);

        assertEquals("SAR-2026-091", first.reportReference());
        assertEquals(64, first.documentHash().length());
        assertEquals(first.documentHash(), second.documentHash());
        assertEquals(96, first.riskScore());
        assertEquals(5, first.transactionDetails().structuredCredits());
        assertEquals(new BigDecimal("247500.00"), first.transactionDetails().actualInflow());
        assertTrue(first.regulatoryReferences().get(0).contains("Section 4.2"));
    }

    private SARReport sar(Long id) {
        return new SARReport(
                1L,
                "10294",
                "SAR-2026-091",
                Typology.SMURFING_STRUCTURING,
                96,
                new BigDecimal("247500.00"),
                new BigDecimal("245000.00"),
                new BigDecimal("49.50"),
                new BigDecimal("6.00"),
                new BigDecimal("98.99"),
                5,
                10,
                "RBI Master Direction - KYC - Section 4.2: structuring guidance",
                "Declared ₹5,000; inflow ₹2,47,500; retention 6 minutes",
                "Five structured credits were consolidated into an offshore transfer.",
                SarStatus.UNDER_REVIEW
        );
    }
}
