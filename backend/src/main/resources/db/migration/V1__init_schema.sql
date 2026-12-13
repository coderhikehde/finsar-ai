CREATE TABLE accounts (
    id                      BIGSERIAL PRIMARY KEY,
    account_number          VARCHAR(32)  NOT NULL UNIQUE,
    holder_name             VARCHAR(255) NOT NULL,
    occupation              VARCHAR(255) NOT NULL,
    declared_monthly_income NUMERIC(18, 2) NOT NULL,
    current_balance         NUMERIC(18, 2) NOT NULL,
    risk_status             VARCHAR(32)  NOT NULL,
    created_at              TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by              VARCHAR(100) NOT NULL DEFAULT 'system'
);

CREATE TABLE transactions (
    id             BIGSERIAL PRIMARY KEY,
    from_account   VARCHAR(64)    NOT NULL,
    to_account     VARCHAR(64)    NOT NULL,
    amount         NUMERIC(18, 2) NOT NULL,
    txn_timestamp  TIMESTAMP      NOT NULL,
    channel        VARCHAR(16)    NOT NULL,
    flag_reason    VARCHAR(512),
    account_id     BIGINT,
    counterparty   VARCHAR(64),
    created_at     TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by     VARCHAR(100)   NOT NULL DEFAULT 'system',
    CONSTRAINT fk_transactions_account FOREIGN KEY (account_id) REFERENCES accounts (id)
);

CREATE TABLE sar_reports (
    id                    BIGSERIAL PRIMARY KEY,
    account_id            BIGINT       NOT NULL,
    account_number        VARCHAR(32)  NOT NULL,
    reference_number      VARCHAR(32)  NOT NULL UNIQUE,
    typology              VARCHAR(64)  NOT NULL,
    risk_score            INTEGER      NOT NULL,
    cited_rbi_clause      VARCHAR(8000) NOT NULL,
    sql_evidence_summary  VARCHAR(8000) NOT NULL,
    narrative_report      VARCHAR(12000) NOT NULL,
    status                VARCHAR(32)  NOT NULL,
    created_at            TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at            TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by            VARCHAR(100) NOT NULL DEFAULT 'system',
    CONSTRAINT fk_sar_reports_account FOREIGN KEY (account_id) REFERENCES accounts (id)
);
