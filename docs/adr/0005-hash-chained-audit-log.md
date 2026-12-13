# ADR 0005 - Hash-chained audit log

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

AML actions must be attributable and tamper-evident. A normal table can be edited by a privileged user without leaving a trace.

## Decision

Append audit entries through an aspect on state-changing REST calls. Each row stores `previous_hash` and `entry_hash`, where the entry hash covers the previous hash, actor, action, entity, before/after JSON, IP and timestamp. `GET /api/v1/audit/verify` recomputes the chain.

## Consequences

- Accidental or naive tampering is detectable.
- The chain lives in the same database it protects; a DB superuser can rewrite the whole chain.
- Production should anchor the latest hash externally (WORM storage, timestamping service or ledger) and restrict audit permissions.
