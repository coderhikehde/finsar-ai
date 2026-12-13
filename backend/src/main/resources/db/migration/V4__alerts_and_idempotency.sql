CREATE TABLE alerts (
    id                 BIGSERIAL PRIMARY KEY,
    account_id         BIGINT       NOT NULL,
    account_number     VARCHAR(32)  NOT NULL,
    rule_id            VARCHAR(32)  NOT NULL,
    severity           VARCHAR(16)  NOT NULL,
    score_contribution INTEGER      NOT NULL,
    title              VARCHAR(255) NOT NULL,
    evidence_json      VARCHAR(4000) NOT NULL,
    typology           VARCHAR(64)  NOT NULL,
    status             VARCHAR(16)  NOT NULL,
    created_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by         VARCHAR(100) NOT NULL DEFAULT 'system',
    CONSTRAINT fk_alerts_account FOREIGN KEY (account_id) REFERENCES accounts (id)
);

CREATE INDEX idx_alerts_account_status ON alerts (account_id, status);
CREATE INDEX idx_alerts_created_at ON alerts (created_at);

CREATE TABLE idempotency_keys (
    idempotency_key VARCHAR(128) PRIMARY KEY,
    request_hash    VARCHAR(64)  NOT NULL,
    response_json   VARCHAR(4000) NOT NULL,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
