CREATE TABLE freeze_requests (
    id                BIGSERIAL PRIMARY KEY,
    account_id        BIGINT       NOT NULL REFERENCES accounts (id),
    account_number    VARCHAR(32)  NOT NULL,
    reason            VARCHAR(1000) NOT NULL,
    requested_by      VARCHAR(64)  NOT NULL,
    requested_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status            VARCHAR(16)  NOT NULL,
    decided_by        VARCHAR(64),
    decided_at        TIMESTAMP,
    decision_comment  VARCHAR(1000)
);

CREATE INDEX idx_freeze_requests_account_status ON freeze_requests (account_number, status);
CREATE INDEX idx_freeze_requests_status ON freeze_requests (status, requested_at);
