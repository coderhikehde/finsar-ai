package com.finsar.infrastructure.ai;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.regex.Pattern;

@Component
public class PiiRedactor {

    private static final List<Redaction> REDACTIONS = List.of(
            new Redaction(Pattern.compile("[\\w.+-]+@[\\w-]+\\.[\\w.]+"), "[REDACTED_EMAIL]"),
            new Redaction(Pattern.compile("\\b[A-Z]{5}[0-9]{4}[A-Z]\\b"), "[REDACTED_PAN]"),
            new Redaction(Pattern.compile("\\b\\d{4}\\s?\\d{4}\\s?\\d{4}\\b"), "[REDACTED_AADHAAR]"),
            new Redaction(Pattern.compile("(?:\\+91[-\\s]?)?\\b[6-9]\\d{9}\\b"), "[REDACTED_PHONE]")
    );

    public String redact(String value) {
        if (value == null) {
            return null;
        }
        String redacted = value;
        for (Redaction redaction : REDACTIONS) {
            redacted = redaction.pattern().matcher(redacted).replaceAll(redaction.replacement());
        }
        return redacted;
    }

    private record Redaction(Pattern pattern, String replacement) {
    }
}
