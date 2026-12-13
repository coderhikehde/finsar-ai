# FinSAR AI - 3-minute demo script

Reset to a clean local demo before recording:

```bash
CONFIRM=yes ./scripts/reset-demo.sh
# restart the backend afterwards
```

## 0:00 - Problem (20s)

"Banks have to detect structuring, layering, mule accounts and income mismatches, then produce a defensible SAR. Manual review is slow and the evidence is scattered. FinSAR AI turns a transaction into an evidence-backed, human-approved dossier."

## 0:20 - Login and dashboard (20s)

1. Sign in as `analyst`.
2. Show the dashboard KPI cards, risk mix and attention table.
3. Point out the role badge and maker-checker notice.

## 0:40 - Import a structuring pattern (30s)

Open a terminal and import the sample CSV:

```bash
python3 scripts/import_csv.py samples/transactions_smurfing.csv \
  --base-url http://localhost:8081 \
  --username admin \
  --password "$DEMO_PASSWORD"
```

Then open **Transactions** and show the five ₹49,500 credits plus the consolidated outflow. Point out burst highlighting and the structured-credit flag.

If the CSV upload UI is available in your build, use it instead and show the preview and import summary.

## 1:10 - Alert and case (20s)

1. Open **Alerts**. Show the persisted rule alerts and score contributions.
2. Open the affected account and the related case.
3. Explain that the alert is not just a red badge: it carries rule ID, severity, evidence and typology.

## 1:30 - Live AI investigation and audit trail (30s)

1. On **Account 360 → #10294**, click **Run investigation**.
2. Open the **Investigation Trail** tab.
3. Expand one step and show the tool name, arguments hash, result hash and latency.
4. Show the narrative split view and the cited evidence.
5. Say: "Every step is persisted and replayable over SSE. The LLM is optional; the deterministic fallback still produces the SAR."

## 2:00 - SAR review, maker-checker and export (30s)

1. Submit the SAR for review as the analyst.
2. Try to approve it: show the maker-checker restriction.
3. Sign in as `compliance`, open **Reports**, add a comment and approve.
4. Open the PDF preview and download the report.
5. Point out the document hash and generated-at timestamp.

## 2:30 - Numbers and architecture (30s)

Show the README or docs on screen:

- PGVector RAG evaluation: **hit@3 = 1.000 (20/20)**
- 1M-transaction run: **92 ms p95** account feed
- Backend: **29 tests**, frontend: **40 Vitest tests** + **1 Playwright journey**
- Architecture: Next.js → Spring Boot/Java 21 → PostgreSQL + PGVector, with optional LLM and deterministic fallback.

Close:

"FinSAR AI is a reference implementation, not a certified filing system. It demonstrates the full analyst loop: ingest, detect, cite, investigate, approve and export."
