# FinSAR AI

**Autonomous AML investigation and SAR drafting, with deterministic evidence and a maker-checker workflow.**

FinSAR AI is a full-stack Anti-Money Laundering investigation platform for detecting structuring, rapid pass-through, layering and cross-border exposure; retrieving RBI/PMLA/FATF context; and producing an FIU-IND-style Suspicious Activity Report for human review.

> Demo/reference implementation. It is not a certified FIU-IND filing system and does not provide legal advice.

## Live demo

- Frontend: **https://finsar-frontend.onrender.com**
- Backend: **https://finsar-backend.onrender.com**
- API docs: **https://finsar-backend.onrender.com/swagger-ui.html**
- Health: **https://finsar-backend.onrender.com/health**

Free Render instances cold-start after inactivity, so the first request can take a few minutes. The login page lists the demo roles and the configured demo hint. Use the `DEMO_PASSWORD` configured for the deployment.

## The problem

AML analysts drown in alerts while regulators require defensible, reproducible evidence. A useful investigation system must:

- calculate financial facts deterministically,
- cite the regulation that justifies escalation,
- preserve a replayable audit trail,
- keep a human in the loop for approval and account freezes,
- and remain useful when an LLM provider is unavailable.

FinSAR AI is built around those constraints.

## What it does

- **Detection engine** - pluggable rules for structuring, rapid pass-through, layering, income mismatch and cross-border exposure, with configurable thresholds.
- **PGVector RAG** - RBI/PMLA/FATF markdown corpus, chunking, embeddings, hybrid vector + full-text retrieval, and source-traceable citations.
- **Agent audit trail** - every investigation tool call is persisted with arguments, result hash, latency and timestamp, and can be streamed over SSE.
- **Grounded SAR generation** - optional OpenAI/Groq narrative synthesis with PII redaction, grounding validation and a deterministic fallback.
- **Maker-checker lifecycle** - `DRAFT → UNDER_REVIEW → APPROVED → FILED`, plus rejection/escalation, with a recorded timeline.
- **Freeze approvals** - a second compliance approver is required; the requester cannot approve their own freeze.
- **Hash-chained audit log** - append-only entries with an integrity-verification endpoint.
- **JWT + RBAC** - analyst, senior analyst, compliance officer and admin roles; rotating refresh cookies.
- **Banking-grade UI** - Next.js 14 App Router portal with dashboard, alerts, cases, Account 360, network graph, reports, SAR review, audit log and dark mode.

## Architecture

```mermaid
flowchart LR
    U[Analyst / Compliance] --> F[Next.js 14 portal]
    F -->|JSON + SSE| B[Spring Boot 3 API]
    B --> R[(PostgreSQL 16 + PGVector)]
    B --> L[Optional LLM provider]
    B --> P[Prometheus / Grafana]
    B --> A[Hash-chained audit log]
    A --> R
```

The backend is layered into `api`, `application`, `domain` and `infrastructure`. Controllers stay thin, DTOs are Java records, and entities are never returned directly. See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Tech stack

| Area | Stack |
| --- | --- |
| Backend | Java 21, Spring Boot 3.3, Spring Web, Spring Data JPA, Spring Security, Spring AI tool contract, Resilience4j |
| Database | PostgreSQL 16, PGVector, Flyway |
| Frontend | Next.js 14 App Router, TypeScript, Tailwind CSS, Radix/shadcn-style primitives, TanStack Query/Table, Recharts, React Flow |
| Observability | Actuator, Micrometer, Prometheus, Grafana, structured JSON logs |
| Export | OpenPDF, JSON |
| Testing | JUnit 5, Mockito, MockMvc, RAG evaluation set, JaCoCo |

## Quick start

Prerequisites: Docker, Java 21, Maven 3.9+, Node 20+.

### Whole stack in Docker

```bash
cp .env.example .env
# Set JWT_SECRET and DEMO_PASSWORD in .env
docker compose up --build
```

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8080`
- Health: `http://localhost:8080/health`

### Local development

```bash
cp .env.example .env
# Set JWT_SECRET and DEMO_PASSWORD in .env
make up                       # PostgreSQL + PGVector
make backend-dev              # Spring Boot on :8080
make frontend-dev             # Next.js on :3000
```

The backend requires PostgreSQL by default. H2 is kept for fast unit tests.

## Demo credentials

The public deployment runs with `DEMO_MODE=true`. `DEMO_PASSWORD` seeds one demo user per role:

| Username | Role | Access |
| --- | --- | --- |
| `analyst` | ANALYST | Read-only demo |
| `senior` | SENIOR_ANALYST | Read-only demo |
| `compliance` | COMPLIANCE_OFFICER | Read-only demo |
| `admin` | ADMIN | Read-only demo |

Use the password configured as `DEMO_PASSWORD` on the backend deployment (Render → `finsar-backend` → Environment). It is a deployment secret and is never committed to this repository; the login page does not display it. Demo users can investigate, run scenarios, approve SARs and exercise maker-checker, but they cannot create or change users, change passwords or import account/transaction data - the backend rejects those calls.

The demo ADMIN can reseed the smurfing, layering and benign scenarios from **Settings → Demo data** or with:

```bash
curl -X POST https://finsar-backend.onrender.com/api/v1/admin/demo/reset \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

Optionally set `NEXT_PUBLIC_DEMO_PASSWORD` locally to show a hint on the login page; never set it in a public deployment.

## Demo scenarios

```bash
./scripts/demo-scenarios.sh
```

The script runs three scenarios against the API:

1. **Smurfing** - 5 × ₹49,500 credits into the student account, then a consolidated offshore outflow. Expected risk: **96/100**, `SMURFING_STRUCTURING`.
2. **Layering** - SWIFT shell inflows and rapid onward transfers through the corporate account. Expected typology: `RAPID_LAYERING`.
3. **Benign** - a normal salaried account investigation for false-positive comparison.

In demo mode, the ADMIN reset endpoint restores the same three scenarios without shell access:

```bash
curl -X POST "$BASE_URL/api/v1/admin/demo/reset" -H "Authorization: Bearer $ADMIN_TOKEN"
```

A 3-minute UI walkthrough is in [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md).

### Sample bank data

[`samples/`](samples/) contains `accounts.csv`, `transactions_clean.csv`, `transactions_smurfing.csv`, `transactions_layering.csv` and a README. Import them with:

```bash
python3 scripts/import_csv.py samples/accounts.csv \
  --base-url http://localhost:8081 --username admin --password "$DEMO_PASSWORD"
```

## Verification

Backend:

```bash
cd backend
mvn verify
```

Frontend:

```bash
cd frontend
npm run lint
npx tsc --noEmit
npm test
npm run test:e2e
npm run build
```

Current measured evidence:

- RAG retrieval evaluation: **hit@3 = 1.000 (20/20)** - [`docs/RAG_EVAL.md`](docs/RAG_EVAL.md)
- Baseline API performance: **25 ms p95** for the account feed and **19 ms p95** for depth-3 graph analysis over 200 requests at concurrency 10 - [`docs/PERFORMANCE.md`](docs/PERFORMANCE.md)
- 1M-transaction PostgreSQL run: **92 ms p95** for the account feed and **708 ms p95** for paginated account transactions after fixing an unbounded feed query and adding the timestamp index - [`docs/PERFORMANCE.md`](docs/PERFORMANCE.md)
- JaCoCo line-coverage gate at 80% for the detection-rule bundle and SAR lifecycle - [`backend/pom.xml`](backend/pom.xml)
- k6 and the graph endpoint at 1M remain open; see `docs/PERFORMANCE.md`.

## Regulatory and security docs

- [`docs/RISK_SCORING.md`](docs/RISK_SCORING.md) - rule contributions and risk formula
- [`docs/COMPLIANCE_MAPPING.md`](docs/COMPLIANCE_MAPPING.md) - PMLA/RBI/FATF mapping and demo assumptions
- [`docs/SECURITY.md`](docs/SECURITY.md) - STRIDE threat model and controls
- [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) - ER diagram
- [`docs/adr/`](docs/adr/) - architecture decision records
- [`docs/openapi.json`](docs/openapi.json) - exported OpenAPI document
- [`docs/LEARNING_GUIDE.md`](docs/LEARNING_GUIDE.md) - beginner-to-advanced explanation of the whole system

## Project layout

```text
backend/      Spring Boot API, rules, RAG, SAR lifecycle, security, tests
frontend/     Next.js banking compliance portal
docs/         Architecture, ADRs, compliance mapping, performance, OpenAPI
infra/        PostgreSQL init, Prometheus/Grafana, k6
deploy/       Reference Render/Vercel deployment configuration
scripts/      Demo helpers
```

## Scope and limitations

- **Data is synthetic.** The accounts, transactions and regulatory corpus are demo data, not real customer records.
- **The SAR output is FIU-IND-style, not an official filing.** The app does not submit to FIU-IND's FINnet portal.
- **The regulatory mapping is a simplified demonstration, not legal advice.** Compliance officers must validate every citation.
- **There is no core-banking integration.** Data enters through the REST ingestion API, CSV importer or seeded demo dataset.
- **The LLM is optional.** A deterministic fallback always produces the SAR narrative.
- **The risk weights are expert-configured**, not a statistically trained production model.
- **The audit chain is not externally anchored**, and demo deployments do not use MFA.
- The GraphQL-free REST API is intentionally simple; the project is a reference implementation, not a certified bank system.

## What I'd do next

- Stream transactions from Kafka or a core-banking event bus instead of request/batch ingestion.
- Move network analysis to a graph database for deep path, cycle and ring queries.
- Add model-based anomaly scoring alongside the explainable rules.
- Implement the real FINnet XML schema and a certified filing workflow.
- Add MFA, WORM audit retention and external hash anchoring.
- Replace the offline hashed embedding with a production all-MiniLM or OpenAI embedding profile.
- Run k6 and optimize the graph endpoint on the 1M-transaction dataset.
- Add a read-only demo mode with a nightly reset and rate limits.

## Status

This repository is a working reference implementation with known demo assumptions. Claims are limited to what is measured or implemented in the repo; see `docs/PERFORMANCE.md`, `docs/EVALUATION.md` (when the labeled evaluation is added) and `docs/COMPLIANCE_MAPPING.md` for the honest boundaries.
