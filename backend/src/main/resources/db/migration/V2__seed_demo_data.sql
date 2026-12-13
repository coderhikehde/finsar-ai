INSERT INTO accounts (account_number, holder_name, occupation, declared_monthly_income, current_balance, risk_status, created_at, updated_at, created_by)
VALUES
    ('10294', 'Aarav Sharma', 'College Student', 5000.00, 2100.00, 'NORMAL', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'system'),
    ('88310', 'Nexus Exports Pvt Ltd', 'Shell Corp', 250000.00, 820000.00, 'NORMAL', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'system'),
    ('44912', 'Priya Nair', 'Salaried Software Engineer', 185000.00, 425000.00, 'NORMAL', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'system');

INSERT INTO transactions (from_account, to_account, amount, txn_timestamp, channel, flag_reason, account_id, counterparty, created_at, updated_at, created_by)
VALUES
    ('CAMPUS-CANTEEN', '10294', 180.00, CURRENT_TIMESTAMP - INTERVAL '4 days', 'UPI', NULL,
     (SELECT id FROM accounts WHERE account_number = '10294'), 'CAMPUS-CANTEEN', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'system'),
    ('FRIEND-RAHUL', '10294', 1200.00, CURRENT_TIMESTAMP - INTERVAL '3 days 2 hours', 'UPI', NULL,
     (SELECT id FROM accounts WHERE account_number = '10294'), 'FRIEND-RAHUL', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'system'),
    ('10294', 'BOOKSTORE-88', 740.00, CURRENT_TIMESTAMP - INTERVAL '2 days', 'UPI', NULL,
     (SELECT id FROM accounts WHERE account_number = '10294'), 'BOOKSTORE-88', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'system'),
    ('10294', 'HOSTEL-MESS', 900.00, CURRENT_TIMESTAMP - INTERVAL '5 hours', 'IMPS', NULL,
     (SELECT id FROM accounts WHERE account_number = '10294'), 'HOSTEL-MESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'system'),
    ('GLOBAL-BUYER-LLC', '88310', 1250000.00, CURRENT_TIMESTAMP - INTERVAL '6 days', 'SWIFT', 'Export receipt - invoice NX-4471',
     (SELECT id FROM accounts WHERE account_number = '88310'), 'GLOBAL-BUYER-LLC', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'system'),
    ('88310', 'SUPPLIER-SHENZHEN', 980000.00, CURRENT_TIMESTAMP - INTERVAL '5 days 4 hours', 'SWIFT', 'Trade payment - invoice NX-4470',
     (SELECT id FROM accounts WHERE account_number = '88310'), 'SUPPLIER-SHENZHEN', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'system'),
    ('88310', 'OPERATING-COSTS', 120000.00, CURRENT_TIMESTAMP - INTERVAL '8 hours', 'NEFT', 'Payroll and office costs',
     (SELECT id FROM accounts WHERE account_number = '88310'), 'OPERATING-COSTS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'system'),
    ('EMPLOYER-TECH-INDIA', '44912', 185000.00, CURRENT_TIMESTAMP - INTERVAL '5 days', 'NEFT', 'Monthly salary credit',
     (SELECT id FROM accounts WHERE account_number = '44912'), 'EMPLOYER-TECH-INDIA', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'system'),
    ('44912', 'LANDLORD-BLR', 45000.00, CURRENT_TIMESTAMP - INTERVAL '4 days', 'IMPS', 'Monthly rent',
     (SELECT id FROM accounts WHERE account_number = '44912'), 'LANDLORD-BLR', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'system'),
    ('44912', 'MUTUAL-FUND-SIP', 30000.00, CURRENT_TIMESTAMP - INTERVAL '3 days', 'NEFT', 'SIP investment',
     (SELECT id FROM accounts WHERE account_number = '44912'), 'MUTUAL-FUND-SIP', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'system'),
    ('44912', 'GROCERY-MART', 6200.00, CURRENT_TIMESTAMP - INTERVAL '6 hours', 'UPI', NULL,
     (SELECT id FROM accounts WHERE account_number = '44912'), 'GROCERY-MART', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'system');
