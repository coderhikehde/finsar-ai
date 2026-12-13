# FinSAR AI - 3-minute demo script

Demo environment: the deployed app runs with `DEMO_MODE=true`, so a persistent
"Demo environment - synthetic data only" banner is visible and the four demo
accounts are read-only (they cannot manage users, change passwords or import
data). Use the `DEMO_PASSWORD` configured on the deployment.

Reset to a clean demo before recording:

```bash
BASE_URL=https://finsar-backend.onrender.com DEMO_PASSWORD=... ./scripts/reset-demo.sh
```

The ADMIN reset restores the smurfing, layering and benign scenarios. It is also
available in **Settings -> Demo data** and keeps users, sessions and the audit log.

## 0:00 - Problem (20s)

"Banks have to detect structuring, layering, mule accounts and income mismatches, then produce a defensible SAR. Manual review is slow and the evidence is scattered. FinSAR AI turns a transaction into an evidence-backed, human-approved dossier."

## 0:20 - Login and dashboard (20s)

1. Open the live URL. Mention the free-tier cold start (the first load can take ~30 seconds) and the synthetic-data banner.
2. Sign in as `analyst` (read-only demo).
3. Show the dashboard KPI cards, risk mix and attention table.
4. Point out the role badge and maker-checker notice.

## 0:40 - Seeded scenarios (30s)

1. Open **Transactions** for account `10294` and show the five ₹49,500 credits plus the consolidated offshore outflow.
2. Point out burst highlighting and the structured-credit flag.
3. Open `88310` to show the SWIFT shell inflows and rapid onward transfers.
4. Say: "The ADMIN reset reseeds these three scenarios - smurfing, layering and a benign salaried account - without shell access."

Demo imports are intentionally disabled for read-only demo users; use the reset
endpoint or a non-demo account if you want to show CSV ingestion.

## 1:10 - Alert and case (20s)

1. Open **Alerts**. Show the persisted rule alerts and score contributions.
2. Open the affected account and the related case.
3. Explain that the alert is not just a red badge: it carries rule ID, severity, evidence and typology.

## 1:30 - Live AI investigation and audit trail (30s)

1. On **Account 360 -> #10294**, click **Run investigation**.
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

- RAG evaluation: **hit@3 = 1.000 (20/20)**
- Backend: **42 tests**; frontend: **40 Vitest tests** + **1 Playwright journey**
- Access-control matrix: every endpoint probed anonymously and as ANALYST, SENIOR_ANALYST, COMPLIANCE_OFFICER, ADMIN and a non-demo ADMIN
- Architecture: Next.js 16 -> Spring Boot/Java 21 -> PostgreSQL + PGVector, with optional LLM and deterministic fallback

Close:

"FinSAR AI is a reference implementation, not a certified filing system. It demonstrates the full analyst loop: ingest, detect, cite, investigate, approve and export."
