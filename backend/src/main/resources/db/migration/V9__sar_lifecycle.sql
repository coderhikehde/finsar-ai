UPDATE sar_reports SET status = 'UNDER_REVIEW' WHERE status IN ('PENDING_REVIEW', 'FROZEN');
UPDATE sar_reports SET status = 'FILED' WHERE status = 'FILED_WITH_FIU';

CREATE TABLE sar_transitions (
    id             BIGSERIAL PRIMARY KEY,
    sar_report_id  BIGINT       NOT NULL REFERENCES sar_reports (id),
    from_status    VARCHAR(32)  NOT NULL,
    to_status      VARCHAR(32)  NOT NULL,
    action         VARCHAR(32)  NOT NULL,
    actor          VARCHAR(64)  NOT NULL,
    comment        VARCHAR(2000),
    created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sar_transitions_report ON sar_transitions (sar_report_id, created_at);
