CREATE INDEX idx_transactions_account_timestamp
    ON transactions (account_id, txn_timestamp);

CREATE INDEX idx_transactions_counterparty
    ON transactions (counterparty);

CREATE INDEX idx_sar_reports_status
    ON sar_reports (status);

CREATE INDEX idx_transactions_from_account_timestamp
    ON transactions (from_account, txn_timestamp);

CREATE INDEX idx_transactions_to_account_timestamp
    ON transactions (to_account, txn_timestamp);
