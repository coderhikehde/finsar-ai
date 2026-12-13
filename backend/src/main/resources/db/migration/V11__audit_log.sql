CREATE TABLE audit_log (
    id            BIGSERIAL PRIMARY KEY,
    actor         VARCHAR(64)  NOT NULL,
    action        VARCHAR(128) NOT NULL,
    entity_type   VARCHAR(64)  NOT NULL,
    entity_id     VARCHAR(255),
    before_json   VARCHAR(8000),
    after_json    VARCHAR(8000),
    ip_address    VARCHAR(64),
    created_at    TIMESTAMP    NOT NULL,
    previous_hash VARCHAR(64)  NOT NULL,
    entry_hash    VARCHAR(64)  NOT NULL UNIQUE
);

CREATE INDEX idx_audit_log_created_at ON audit_log (created_at DESC);
CREATE INDEX idx_audit_log_actor ON audit_log (actor);
CREATE INDEX idx_audit_log_entity ON audit_log (entity_type, entity_id);
