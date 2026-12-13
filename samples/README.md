# Sample bank data

These files reproduce the demo scenarios through the real API.

## Files

| File | Purpose |
| --- | --- |
| `accounts.csv` | Onboard three extra customer accounts (66001, 66002, 66003) |
| `transactions_clean.csv` | Benign activity with no expected burst alert |
| `transactions_smurfing.csv` | 5 × ₹49,500 credits into 10294 + ₹2,45,000 offshore outflow |
| `transactions_layering.csv` | SWIFT shell fan-in / fan-out through 88310 |

The transaction files use `now-6m`, `now`, and similar relative timestamps. The importer resolves them when the file is loaded, so the burst window is always current.

## Import

Start the backend, then use the importer with a demo account that can write data:

```bash
python3 scripts/import_csv.py samples/accounts.csv \
  --base-url http://localhost:8081 \
  --username admin \
  --password "$DEMO_PASSWORD"
```

Then:

```bash
python3 scripts/import_csv.py samples/transactions_clean.csv \
  --base-url http://localhost:8081 --username admin --password "$DEMO_PASSWORD"

python3 scripts/import_csv.py samples/transactions_smurfing.csv \
  --base-url http://localhost:8081 --username admin --password "$DEMO_PASSWORD"

python3 scripts/import_csv.py samples/transactions_layering.csv \
  --base-url http://localhost:8081 --username admin --password "$DEMO_PASSWORD"
```

The importer logs in, detects account versus transaction headers, and sends idempotent batches. Re-running the same transaction file replays the same idempotency keys rather than duplicating rows.

## Expected result

- **Smurfing:** risk around **96/100**, `SMURFING_STRUCTURING`, structuring + rapid pass-through + income mismatch + cross-border.
- **Layering:** `RAPID_LAYERING`, high risk, multiple shell counterparties.
- **Clean:** low or zero risk.

After importing, open the Alerts page or query:

```bash
curl "http://localhost:8081/api/v1/alerts?size=20" -H "Authorization: Bearer $TOKEN"
```

The browser CSV upload screen is not included in this snapshot; the CLI importer above is the supported bulk path.
