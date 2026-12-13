# FinSAR AI - 3-minute demo script

> For a repeatable demo, reset the demo database first: `docker compose down -v && docker compose up -d --wait postgres`, then restart the backend. This deletes local demo data.

## 0:00 - Login (20s)

Open the frontend and sign in as **analyst** with `DEMO_PASSWORD`.

Say: "The analyst role can investigate and draft, but cannot approve or freeze."

## 0:20 - Dashboard (20s)

Point to the KPI strip and the risk/typology views. Mention that the views are derived from live API data where an endpoint exists, and that the UI shows honest empty states where one does not.

## 0:40 - Account 360 and investigation (45s)

1. Open **Accounts → #10294 Aarav Sharma**.
2. Point out the declared income of **₹5,000/month** and the student KYC profile.
3. Click **Run AI Investigation**.
4. In the Investigation Trail, expand a step. Explain that each step is persisted with tool name, arguments, result hash and latency, and streamed over SSE.
5. Expected result after the smurfing scenario: **96/100**, `SMURFING_STRUCTURING`, **49.5×** declared income, **6-minute** time-to-outflow and **98.99%** pass-through.

If the account has no recent burst data, run the demo script first:

```bash
DEMO_PASSWORD=... ./scripts/demo-scenarios.sh
```

## 1:25 - Narrative and graph (35s)

1. In the case view, hover a sentence in the narrative and show the linked evidence row.
2. Show the word-level diff between the AI draft and the analyst edit.
3. Open **Network Graph**, set depth 3, and highlight the fan-in/fan-out hub.
4. Explain that the graph is derived from real account-to-account transactions.

## 2:00 - Maker-checker (30s)

1. As **analyst**, submit the SAR for review.
2. Try to approve it: the UI explains that the analyst role is not permitted.
3. Sign out, sign in as **compliance**, open **Reports**, review the timeline, add a comment and approve.
4. Optionally file it and show the terminal `FILED` state.

Say: "The maker and checker must be different people."

## 2:30 - Freeze and audit (25s)

1. Show the freeze request created from Account 360.
2. As **compliance**, approve it with a comment.
3. Open **Audit Log**, filter by actor, and click **Verify chain**.
4. Show "Audit hash chain is intact."

## 2:55 - Close (5s)

"FinSAR AI combines deterministic financial rules, traceable regulatory RAG, a replayable agent audit trail, and human approval controls. The LLM is optional; the deterministic path always produces a SAR. It is a reference implementation, not a certified filing system."
