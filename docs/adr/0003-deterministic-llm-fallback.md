# ADR 0003 - Deterministic narrative fallback

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

A live compliance demo cannot fail because an external LLM is unavailable, rate-limited or returns an ungrounded narrative. Regulators also need the report to be reproducible.

## Decision

Attempt optional OpenAI/Groq-compatible synthesis when a key is configured. Apply PII redaction and a post-generation grounding check. On any missing key, timeout, provider error, circuit-breaker opening or grounding failure, use the deterministic FIU-IND narrative built from the structured evidence.

The fallback has the same SAR structure and legal fields as the LLM path.

## Consequences

- The demo and the API never hard-fail because of an LLM outage.
- The deterministic narrative is less fluent but auditable.
- LLM use must still be disclosed and governed in production.
