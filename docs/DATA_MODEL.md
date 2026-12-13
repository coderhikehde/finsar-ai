# Data Model

The persistence model is PostgreSQL 16 with PGVector. Flyway owns the schema and Hibernate validates it.

## ER diagram

```mermaid
erDiagram
    ACCOUNTS ||--o{ TRANSACTIONS : "monitored account"
    ACCOUNTS ||--o{ SAR_REPORTS : "subject"
    ACCOUNTS ||--o{ ALERTS : "raises"
    ACCOUNTS ||--o{ FREEZE_REQUESTS : "freeze target"
    SAR_REPORTS ||--o{ SAR_TRANSITIONS : "lifecycle"
    INVESTIGATION_RUNS ||--o{ INVESTIGATION_STEPS : "audit trail"
    USERS ||--o{ REFRESH_TOKENS : "sessions"

    ACCOUNTS {
        bigint id PK
        varchar account_number UK
        varchar holder_name
        varchar occupation
        numeric declared_monthly_income
        numeric current_balance
        varchar risk_status
        timestamp created_at
        timestamp updated_at
        varchar created_by
    }

    TRANSACTIONS {
        bigint id PK
        varchar from_account
        varchar to_account
        numeric amount
        timestamp txn_timestamp
        varchar channel
        varchar flag_reason
        bigint account_id FK
        varchar counterparty
        timestamp created_at
        timestamp updated_at
        varchar created_by
    }

    SAR_REPORTS {
        bigint id PK
        bigint account_id FK
        varchar account_number
        varchar reference_number UK
        varchar typology
        integer risk_score
        numeric actual_inflow
        numeric actual_outflow
        numeric income_multiple
        numeric retention_minutes
        numeric retention_percent
        integer structured_count
        integer window_minutes
        varchar cited_rbi_clause
        varchar sql_evidence_summary
        varchar narrative_report
        varchar status
        timestamp created_at
        timestamp updated_at
        varchar created_by
    }

    ALERTS {
        bigint id PK
        bigint account_id FK
        varchar account_number
        varchar rule_id
        varchar severity
        integer score_contribution
        varchar title
        varchar evidence_json
        varchar typology
        varchar status
        timestamp created_at
        timestamp updated_at
        varchar created_by
    }

    INVESTIGATION_RUNS {
        uuid id PK
        varchar account_number
        varchar status
        varchar typology
        integer risk_score
        bigint sar_report_id
        timestamp created_at
        timestamp completed_at
    }

    INVESTIGATION_STEPS {
        bigint id PK
        uuid investigation_id FK
        integer step_number
        varchar tool_name
        varchar arguments_json
        varchar result_hash
        varchar result_summary
        integer estimated_tokens
        bigint latency_ms
        varchar status
        timestamp created_at
    }

    SAR_TRANSITIONS {
        bigint id PK
        bigint sar_report_id FK
        varchar from_status
        varchar to_status
        varchar action
        varchar actor
        varchar comment
        timestamp created_at
    }

    FREEZE_REQUESTS {
        bigint id PK
        bigint account_id FK
        varchar account_number
        varchar reason
        varchar requested_by
        timestamp requested_at
        varchar status
        varchar decided_by
        timestamp decided_at
        varchar decision_comment
    }

    USERS {
        bigint id PK
        varchar username UK
        varchar password_hash
        varchar display_name
        varchar role
        boolean enabled
        timestamp created_at
        timestamp updated_at
    }

    REFRESH_TOKENS {
        bigint id PK
        bigint user_id FK
        varchar token_hash UK
        timestamp expires_at
        boolean revoked
        timestamp created_at
    }

    AUDIT_LOG {
        bigint id PK
        varchar actor
        varchar action
        varchar entity_type
        varchar entity_id
        varchar before_json
        varchar after_json
        varchar ip_address
        timestamp created_at
        varchar previous_hash
        varchar entry_hash UK
    }

    REGULATORY_CHUNKS {
        bigint id PK
        varchar chunk_id UK
        varchar source
        varchar clause
        varchar version
        date effective_date
        varchar title
        varchar tags
        text content
        vector embedding
        timestamp created_at
    }

    IDEMPOTENCY_KEYS {
        varchar idempotency_key PK
        varchar request_hash
        varchar response_json
        timestamp created_at
    }
```

## Notes

- `ACCOUNTS`, `TRANSACTIONS`, `SAR_REPORTS`, `ALERTS`, `INVESTIGATION_RUNS`, `INVESTIGATION_STEPS`, `SAR_TRANSITIONS`, `FREEZE_REQUESTS`, `USERS`, `REFRESH_TOKENS` and `AUDIT_LOG` are managed by Flyway migrations and Hibernate validation.
- `REGULATORY_CHUNKS` and `IDEMPOTENCY_KEYS` are accessed with JDBC/JdbcTemplate for vector and key-value semantics.
- The `ACCOUNTS ||--o{ TRANSACTIONS` line is a logical relationship; the current `Transaction` entity stores `accountId` as a scalar with a database FK but no JPA association.
- Audit columns (`created_at`, `updated_at`, `created_by`) come from `AuditableEntity` on the main domain entities.
- Money columns are `NUMERIC(18,2)` and Java `BigDecimal`. Floating point is used only for ratio/score calculations, not stored balances.
- `SAR_REPORTS.status` follows the lifecycle in `SarLifecycle`: `DRAFT`, `UNDER_REVIEW`, `APPROVED`, `FILED`, `REJECTED`, `ESCALATED`.
- The audit hash chain is `entry_hash = SHA-256(previous_hash | actor | action | entity | before | after | ip | timestamp)`.
