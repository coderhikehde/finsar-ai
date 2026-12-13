# ADR 0004 - Maker-checker for SAR and freeze decisions

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

A single analyst approving their own SAR or freezing an account creates fraud, error and repudiation risk. Regulated AML operations normally separate preparation from approval.

## Decision

Enforce a maker-checker separation:
- SAR approval, rejection and filing require a compliance officer (or admin) who is not the SAR author.
- Freeze requests require a compliance/admin approver who is not the requester.
- Every transition is recorded with actor, timestamp, comment and an audit entry.

## Consequences

- Four-eyes control on high-impact actions.
- Demo operations need two accounts to complete an approval flow.
- The ADMIN role remains powerful and should be separated from compliance duties in production.
