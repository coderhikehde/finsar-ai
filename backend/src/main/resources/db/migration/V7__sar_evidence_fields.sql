ALTER TABLE sar_reports
    ADD COLUMN actual_inflow      NUMERIC(18, 2) NOT NULL DEFAULT 0,
    ADD COLUMN actual_outflow     NUMERIC(18, 2) NOT NULL DEFAULT 0,
    ADD COLUMN income_multiple    NUMERIC(10, 2) NOT NULL DEFAULT 0,
    ADD COLUMN retention_minutes  NUMERIC(8, 2)  NOT NULL DEFAULT 0,
    ADD COLUMN retention_percent  NUMERIC(8, 2)  NOT NULL DEFAULT 0,
    ADD COLUMN structured_count   INTEGER        NOT NULL DEFAULT 0,
    ADD COLUMN window_minutes     INTEGER        NOT NULL DEFAULT 10;
