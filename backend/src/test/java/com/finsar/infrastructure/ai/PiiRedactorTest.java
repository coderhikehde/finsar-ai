package com.finsar.infrastructure.ai;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PiiRedactorTest {

    private final PiiRedactor redactor = new PiiRedactor();

    @Test
    void redactsPanAadhaarPhoneAndEmail() {
        String input = "PAN ABCDE1234F, Aadhaar 1234 5678 9012, phone +91 9876543210, email aarav@example.com";
        String output = redactor.redact(input);

        assertFalse(output.contains("ABCDE1234F"));
        assertFalse(output.contains("1234 5678 9012"));
        assertFalse(output.contains("9876543210"));
        assertFalse(output.contains("aarav@example.com"));
        assertTrue(output.contains("[REDACTED_PAN]"));
        assertTrue(output.contains("[REDACTED_AADHAAR]"));
        assertTrue(output.contains("[REDACTED_PHONE]"));
        assertTrue(output.contains("[REDACTED_EMAIL]"));
    }

    @Test
    void leavesAccountNumbersAndOrdinaryTextUntouched() {
        String input = "Account #10294 transferred INR 49,500 to OFFSHORE-BENEFICIARY-77";
        assertTrue(redactor.redact(input).contains("#10294"));
        assertTrue(redactor.redact(input).contains("49,500"));
    }
}
