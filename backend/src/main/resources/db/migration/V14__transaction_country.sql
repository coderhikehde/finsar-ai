ALTER TABLE transactions
    ADD COLUMN counterparty_country VARCHAR(56);

CREATE INDEX idx_transactions_country ON transactions (counterparty_country);
