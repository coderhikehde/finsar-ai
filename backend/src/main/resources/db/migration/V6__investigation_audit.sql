CREATE TABLE investigation_runs (
    id             UUID PRIMARY KEY,
    account_number VARCHAR(32) NOT NULL,
    status         VARCHAR(24) NOT NULL,
    typology       VARCHAR(64),
    risk_score     INTEGER,
    sar_report_id  BIGINT,
    created_at     TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at   TIMESTAMP
);

CREATE TABLE investigation_steps (
    id               BIGSERIAL PRIMARY KEY,
    investigation_id UUID         NOT NULL REFERENCES investigation_runs (id),
    step_number      INTEGER      NOT NULL,
    tool_name        VARCHAR(64)  NOT NULL,
    arguments_json   VARCHAR(4000) NOT NULL,
    result_hash      VARCHAR(64)  NOT NULL,
    result_summary   VARCHAR(2000) NOT NULL,
    estimated_tokens INTEGER      NOT NULL,
    latency_ms       BIGINT       NOT NULL,
    status           VARCHAR(24)  NOT NULL,
    created_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_investigation_step UNIQUE (investigation_id, step_number)
);

CREATE INDEX idx_investigation_steps_run ON investigation_steps (investigation_id, step_number);
CREATE INDEX idx_investigation_runs_account ON investigation_runs (account_number, created_at);
