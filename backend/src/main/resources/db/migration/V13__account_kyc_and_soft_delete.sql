ALTER TABLE accounts
    ADD COLUMN account_type VARCHAR(16) NOT NULL DEFAULT 'SAVINGS',
    ADD COLUMN pan          VARCHAR(10),
    ADD COLUMN kyc_status   VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    ADD COLUMN deleted      BOOLEAN     NOT NULL DEFAULT FALSE,
    ADD COLUMN deleted_at   TIMESTAMP;

CREATE INDEX idx_accounts_deleted ON accounts (deleted);
CREATE INDEX idx_accounts_kyc_status ON accounts (kyc_status);
