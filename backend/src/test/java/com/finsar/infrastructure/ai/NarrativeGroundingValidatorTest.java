package com.finsar.infrastructure.ai;

import com.finsar.api.dto.AmlDtos.AccountDto;
import com.finsar.api.dto.AmlDtos.EvidenceDto;
import com.finsar.api.dto.AmlDtos.RegulatoryClauseDto;
import com.finsar.api.dto.AmlDtos.VelocityMetricsDto;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class NarrativeGroundingValidatorTest {

    private final NarrativeGroundingValidator validator = new NarrativeGroundingValidator();

    @Test
    void acceptsNarrativeWhoseAmountsAndAccountExistInEvidence() {
        assertTrue(validator.isGrounded(
                "Account #10294 received ₹2,47,500 against declared income ₹5,000 and sent ₹2,45,000 onward.",
                account(), metrics(), evidence(), clause()
        ));
    }

    @Test
    void rejectsInventedAmount() {
        assertFalse(validator.isGrounded(
                "Account #10294 received ₹9,99,999 from an unknown sender.",
                account(), metrics(), evidence(), clause()
        ));
    }

    @Test
    void rejectsForeignAccountMentionAndInventedDate() {
        assertFalse(validator.isGrounded(
                "Account #99999 received ₹2,47,500 on 2020-01-01.",
                account(), metrics(), evidence(), clause()
        ));
    }

    private AccountDto account() {
        return new AccountDto(1L, "10294", "Aarav Sharma", "College Student",
                new BigDecimal("5000.00"), new BigDecimal("4600.00"), "NORMAL",
                "SAVINGS", "ABCDE1234F", "VERIFIED");
    }

    private VelocityMetricsDto metrics() {
        return new VelocityMetricsDto(
                "10294", 6, 5,
                new BigDecimal("247500.00"), new BigDecimal("247500.00"), new BigDecimal("245000.00"),
                new BigDecimal("5000.00"), 49.5, 6.0, 98.99, 6, 1, 10, "test window"
        );
    }

    private EvidenceDto evidence() {
        return new EvidenceDto(
                new BigDecimal("5000.00"), new BigDecimal("247500.00"), new BigDecimal("245000.00"),
                49.5, 5, 6.0, 98.99, 6, "test window", "select 1"
        );
    }

    private RegulatoryClauseDto clause() {
        return new RegulatoryClauseDto(
                "RBI-KYC-4.2", "RBI Master Direction - KYC", "Section 4.2",
                "Structuring", "Credits of Rs.45,000-Rs.49,999 below Rs.50,000 require review.", 0.9
        );
    }
}
