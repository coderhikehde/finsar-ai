# FinSAR AI - Learning Guide

This guide explains the project from first principles. It assumes no prior knowledge of AML, Spring Boot, Next.js or vector databases.

Repository: https://github.com/coderhikehde/finsar-ai

---

## 1. The domain in plain English

Banks must detect and report money laundering.

- **AML**: Anti-Money Laundering.
- **SAR**: Suspicious Activity Report. A formal report sent to the regulator.
- **STR**: Suspicious Transaction Report. Often used interchangeably with SAR.
- **FIU-IND**: Financial Intelligence Unit - India, which receives reports.
- **PMLA**: Prevention of Money Laundering Act, 2002.
- **RBI**: Reserve Bank of India, which issues KYC/AML directions.
- **FATF**: Financial Action Task Force, which publishes international AML recommendations.
- **KYC**: Know Your Customer.
- **PAN**: Permanent Account Number, the Indian tax identifier.

Common suspicious patterns:

- **Structuring / smurfing**: splitting money into amounts just below a reporting threshold, such as five ₹49,500 credits instead of one ₹2,47,500 transfer.
- **Layering**: moving money through many accounts or companies to hide its origin.
- **Mule accounts**: accounts used to receive and immediately forward someone else's money.
- **Rapid pass-through**: money enters and leaves within minutes.
- **Income mismatch**: an account receives far more than its declared income should allow.

FinSAR AI detects those patterns, retrieves regulatory context, drafts a SAR, and keeps humans in control of approval.

---

## 2. The product in one picture

```mermaid
flowchart LR
    B[Browser: Next.js frontend] -->|JSON + SSE| A[Spring Boot backend]
    A -->|SQL / JDBC| P[(PostgreSQL + PGVector)]
    A -->|optional redacted prompt| L[OpenAI or Groq]
    A -->|metrics| M[Prometheus / Grafana]
```

- **Frontend**: login, dashboard, accounts, alerts, cases, network graph, reports, audit log.
- **Backend**: rules, scoring, RAG, SAR lifecycle, security, audit.
- **Database**: accounts, transactions, SARs, alerts, users, regulatory chunks, audit entries.
- **PGVector**: PostgreSQL extension for storing and searching embedding vectors.
- **LLM**: optional narrative writer. A deterministic fallback always works.

---

## 3. Technology explained

### Backend

| Technology | What it does |
| --- | --- |
| Java 21 | Programming language and runtime |
| Virtual threads | Lightweight threads for many concurrent I/O tasks |
| Spring Boot 3.3 | Application framework and dependency wiring |
| Spring Web | HTTP controllers and JSON |
| Spring Data JPA | Maps Java objects to database tables |
| Hibernate | JPA implementation |
| Flyway | Versioned database migrations |
| PostgreSQL 16 | Relational database |
| PGVector | Vector column type and cosine-distance search |
| Spring Security | Authentication and authorization |
| JWT | Signed access token |
| BCrypt | Slow password hashing |
| Resilience4j | Retry and circuit breaker |
| Spring AI | `@Tool` annotation and `EmbeddingModel` interface |
| OpenPDF | PDF generation |
| Micrometer / Prometheus | Metrics |
| Logback | Structured JSON logging |

### Frontend

| Technology | What it does |
| --- | --- |
| Next.js 14 | React framework with App Router |
| React | Component-based UI |
| TypeScript | Typed JavaScript |
| Tailwind CSS | Utility-first styling |
| Radix UI | Accessible headless primitives |
| TanStack Query | Server-state fetching and caching |
| TanStack Table | Tables, sorting, filtering, pagination |
| Recharts | Charts |
| React Flow | Interactive network graph |
| MSW | Mock API in tests |
| Vitest | Unit/component test runner |
| Playwright | Browser end-to-end tests |

### Infrastructure

Docker, Docker Compose, GitHub Actions, Prometheus, Grafana and k6.

---

## 4. Repository map

```text
backend/      Spring Boot API
frontend/     Next.js compliance portal
docs/         architecture, ADRs, compliance, performance, OpenAPI
infra/        PostgreSQL init, Prometheus/Grafana, k6
deploy/       Render and Vercel reference configuration
scripts/      demo helpers
docker-compose.yml
Makefile
CLAUDE.md     engineering contract
README.md
```

Backend layers:

```text
api/            controllers, request/response records, error handling
application/    use cases: investigation, detection, RAG, ingestion, auth, lifecycle
domain/         entities, enums, value objects, SAR state machine
infrastructure/ repositories, PGVector, AI adapters, security, config, observability
```

Controllers stay thin. Business logic lives in services. Entities are never returned directly to the browser.

---

## 5. Database model

Flyway migrations are in `backend/src/main/resources/db/migration/`.

| Table | Meaning |
| --- | --- |
| `accounts` | Bank customer accounts |
| `transactions` | Money movements |
| `sar_reports` | Suspicious Activity Reports |
| `alerts` | Rule-engine findings |
| `investigation_runs` | One investigation execution |
| `investigation_steps` | Every tool call in an investigation |
| `sar_transitions` | SAR lifecycle history |
| `freeze_requests` | Maker-checker freeze requests |
| `users` | Login accounts and roles |
| `refresh_tokens` | Rotating refresh tokens |
| `audit_log` | Hash-chained append-only audit entries |
| `regulatory_chunks` | Regulatory text and vector embeddings |
| `idempotency_keys` | Deduplication of ingestion requests |

Main entities inherit `created_at`, `updated_at` and `created_by` from `AuditableEntity`. JPA auditing fills them automatically.

`spring.jpa.hibernate.ddl-auto=validate` means Hibernate checks the schema but never changes it. Flyway owns all schema changes.

Important indexes include:

```text
transactions(account_id, txn_timestamp)
transactions(counterparty)
transactions(txn_timestamp DESC)
sar_reports(status)
regulatory_chunks vector HNSW index
regulatory_chunks full-text GIN index
alerts(account_id, status)
audit_log(created_at)
```

The 1M-row test proved why indexes matter: the account feed initially scanned all rows at **1,627 ms p95**. After using a database-side top-60 query and adding the timestamp index, it measured **92 ms p95**.

---

## 6. Backend anatomy

### Startup

`FinSarApplication` starts Spring Boot and enables configuration-property scanning, scheduling and JPA auditing.

On startup:

1. Flyway applies migrations.
2. Hibernate validates entities.
3. `RegulationIngestionService` chunks regulatory markdown and stores embeddings.
4. `DemoUserInitializer` creates demo users when `DEMO_PASSWORD` is set.
5. The database already contains seeded accounts and baseline transactions from Flyway.

### Controllers

- `AMLController`: accounts, simulation, investigation.
- `TransactionIngestionController`: transaction ingestion.
- `GraphController`: network graph and shortest path.
- `SarLifecycleController`: submit, approve, reject, escalate, file.
- `SarExportController`: JSON/PDF export.
- `FreezeApprovalController`: freeze requests.
- `AuditController`: audit search and chain verification.
- `AuthController`: login, refresh, logout.
- `UserAdminController`: admin user management.
- `InvestigationController`: SSE stream.
- `ComplianceQueryController`: paginated alerts, SARs, transactions, regulations.

### DTOs

DTOs are immutable Java records. For example, `AccountDto` exposes only API-safe account fields. JPA entities stay inside the backend.

### Services

| Service | Responsibility |
| --- | --- |
| `AccountService` | Account feed and system status |
| `SimulationService` | Smurfing and layering demo injections |
| `AMLInvestigationTools` | Deterministic Spring AI tool methods |
| `DetectionEngine` | Runs all detection rules |
| `RegulatoryKnowledgeBase` | Hybrid PGVector retrieval |
| `RegulationIngestionService` | Chunk and embed regulatory documents |
| `LlmSynthesisService` | Optional OpenAI/Groq narrative |
| `NarrativeGroundingValidator` | Rejects invented facts |
| `PiiRedactor` | Redacts PAN, Aadhaar, phone, email |
| `InvestigationService` | Orchestrates investigation and SAR creation |
| `AgentStepRecorder` | Persists tool steps, hashes and latency |
| `InvestigationStreamService` | Streams steps over SSE |
| `SarLifecycleService` | SAR state machine and maker-checker |
| `FreezeApprovalService` | Second-approval freeze workflow |
| `SarExportService` | FIU-IND-style JSON and PDF |
| `IngestionService` | Idempotent async ingestion |
| `IncrementalDetectionService` | Rescores accounts and stores alerts |
| `AuthService` | Login, JWT, refresh rotation, logout |
| `AuditService` | Hash-chain append and verification |

---

## 7. Detection engine

### Metrics

`calculateVelocityAndStructuringMetrics` examines a rolling 10-minute window and computes:

- transaction count,
- structured credits between ₹45,000 and ₹49,999,
- structured total,
- total inflow and outflow,
- declared monthly income,
- income multiple,
- time to outflow,
- retention percentage,
- unique counterparties,
- cross-border count.

Smurfing example:

```text
inflow     = 5 × ₹49,500 = ₹2,47,500
declared   = ₹5,000
multiple   = 49.5×
outflow    = ₹2,45,000
retention  = 98.99% passed through
time       = 6 minutes
```

### Rules

Every rule implements:

```java
List<Alert> evaluate(AccountContext context);
```

Rules:

- `StructuringRule`
- `RapidPassThroughRule`
- `LayeringRule`
- `IncomeMismatchRule`
- `CrossBorderRule`

An alert contains a rule ID, severity, score contribution, title, structured evidence and typology.

Thresholds live under `finsar.detection` in `application.yml`.

### Risk score

```text
riskScore = min(99, sum of alert contributions)
```

Smurfing:

```text
Structuring   45
Pass-through  20
Income        25
Cross-border   6
-----------------
Total          96
```

Typology priority:

1. smurfing alert,
2. otherwise rapid layering,
3. otherwise mule account,
4. no alerts means `NO_SUSPICION`.

The formula is documented in `docs/RISK_SCORING.md`.

---

## 8. RAG: regulatory retrieval

RAG means Retrieval-Augmented Generation: retrieve facts first, then generate or decide.

### Corpus

Markdown files in `backend/src/main/resources/regulations/` with:

```text
source, clause, version, effectiveDate, title, tags
```

### Ingestion

1. Load markdown.
2. Chunk it.
3. Embed each chunk into a vector.
4. Store text and vector in `regulatory_chunks`.

The default embedding is an offline deterministic hashed embedding implementing Spring AI's `EmbeddingModel`. OpenAI embeddings are configurable. Production would use a trained embedding model such as all-MiniLM.

### Hybrid search

```text
vector score  = cosine similarity
keyword score = PostgreSQL full-text rank
hybrid        = 0.7 × vector + 0.3 × keyword
```

This combines semantic matching with exact legal terms.

### Evaluation

`docs/RAG_EVAL.md` records:

```text
RAG_EVAL hit@3 = 1.000 (20/20)
```

For 20 anomaly-to-clause pairs, the expected clause appeared in the top three every time. This is a retrieval check, not legal proof.

---

## 9. Investigation pipeline and SSE

`POST /api/aml/investigate/{accountNumber}`:

1. Find the account.
2. Create an `InvestigationRun` UUID.
3. Execute tools through `AgentStepRecorder`.
4. Persist tool name, arguments, SHA-256 result hash, summary, tokens, latency and timestamp.
5. Run the detection engine.
6. Retrieve regulations.
7. Build evidence.
8. Try the LLM narrative or use the deterministic fallback.
9. Redact PII before any external call.
10. Validate the narrative against evidence.
11. Save the SAR as `DRAFT`.
12. Complete the run.
13. Return SAR, metrics, evidence, citations, logs and graph.

Step and token budgets are capped by `finsar.agent.*`.

SSE endpoint:

```text
GET /api/v1/investigations/{id}/stream
```

Events:

```text
connected
step
step
complete
```

The frontend uses `fetch()` instead of `EventSource` because it needs the bearer token.

The current agent runs a deterministic tool sequence. It uses the Spring AI tool contract and audit trail, but an LLM does not yet choose tools dynamically.

---

## 10. LLM safety and fallback

The LLM is optional.

If `OPENAI_API_KEY` or `GROQ_API_KEY` is present, the backend calls an OpenAI-compatible endpoint. Otherwise it uses a deterministic template.

Controls:

- PII redaction before provider calls.
- Grounding validation: amounts, account mentions and dates must exist in the evidence.
- Resilience4j retry and circuit breaker.
- Prompt version and model name logged.
- Ungrounded output is rejected.

The demo therefore works even when the provider is absent or returns 401.

---

## 11. SAR lifecycle and maker-checker

```text
DRAFT → UNDER_REVIEW → APPROVED → FILED
                     ↘ REJECTED
                     ↘ ESCALATED → UNDER_REVIEW / APPROVED / REJECTED
```

`SarLifecycle` enforces valid transitions.

Maker-checker:

- the author cannot approve or file,
- compliance officer or admin can approve/reject/file,
- every transition stores actor, time and comment.

Freeze workflow:

```text
request → PENDING → different compliance approver → APPROVED → account FROZEN
```

---

## 12. Security

### Authentication

1. Username and password.
2. BCrypt verifies the password.
3. Short-lived JWT access token returned.
4. Rotating refresh token stored in an HttpOnly, SameSite=Strict cookie.
5. Frontend keeps the access token in memory/sessionStorage.
6. Refresh endpoint rotates the token.
7. Logout revokes it.

### Authorization

Roles:

```text
ANALYST
SENIOR_ANALYST
COMPLIANCE_OFFICER
ADMIN
```

Enforced with Spring Security method rules.

### Other controls

- CORS allow-list.
- CSP, frame denial, HSTS.
- Request size limits.
- Login rate limiting.
- Secrets only through environment variables.
- Idempotency keys.
- Hash-chained audit log.

Hash chain:

```text
entry_hash = SHA-256(previous_hash | actor | action | entity | before | after | IP | timestamp)
```

Changing an old row breaks all later hashes. `/api/v1/audit/verify` recomputes the chain. It detects tampering but cannot prevent a database superuser from rewriting the entire chain unless the latest hash is anchored externally.

---

## 13. Frontend

Routes:

```text
(auth)/login
(app)/dashboard
(app)/alerts
(app)/cases
(app)/accounts
(app)/transactions
(app)/network
(app)/regulations
(app)/reports
(app)/audit
(app)/settings
```

Auth provider:

- restores sessionStorage session,
- otherwise refreshes with the cookie,
- exposes login, logout, refresh and role checks,
- warns before expiry and after idle time.

Middleware uses a non-sensitive hint cookie. The provider revalidates the real token.

API functions live in `lib/api.ts`; query hooks in `lib/queries.ts`. The generated OpenAPI types are in `lib/api-schema.ts`, with the typed client in `lib/openapi-client.ts`.

UI primitives are in `components/ui/`; shell components in `components/shell/`; investigation components in `components/investigation/`; network graph in `components/network/`; data table in `components/data/`.

Design documentation: `frontend/DESIGN.md`.

---

## 14. Tests

### Backend

26 JUnit/Mockito/Spring tests cover:

- graph cycles, rings, shortest path and depth,
- detection rule boundaries,
- RAG evaluation,
- SAR lifecycle,
- PII redaction,
- narrative grounding,
- audit hash linkage,
- SAR export,
- security/RBAC.

JaCoCo enforces 80% line coverage on the detection-rule bundle and SAR lifecycle.

### Frontend

40 Vitest tests across 7 files:

- INR/lakh/crore and IST formatting,
- dashboard derivation,
- sentence splitting,
- risk badges,
- data table,
- auth provider,
- MSW-backed account page.

One Playwright journey:

```text
login → alert → account → investigation → narrative → submit SAR
```

---

## 15. Docker and observability

Docker Compose runs:

- PostgreSQL + PGVector,
- backend,
- frontend,
- optional Prometheus and Grafana under the `observability` profile.

Dockerfiles are multi-stage and run as non-root.

Prometheus scrapes `/actuator/prometheus`. Grafana shows investigation throughput, LLM outcomes, detection p95, alerts by typology and JVM heap.

`infra/k6/aml-load.js` is the load-test harness.

---

## 16. Full demo walkthrough

1. Login as `analyst`.
2. Run `DEMO_PASSWORD=... ./scripts/demo-scenarios.sh` if you want scripted data.
3. Smurfing injects 5 × ₹49,500 and a ₹2,45,000 outflow.
4. The investigation calculates 49.5× income, 6-minute retention and 98.99% pass-through.
5. Detection produces 96/100.
6. RAG retrieves RBI KYC Section 4.2.
7. The SAR is saved as `DRAFT`.
8. The analyst submits it.
9. A compliance officer approves and files it.
10. A freeze request is raised and approved by a different compliance user.
11. The audit page verifies the hash chain.

---

## 17. Honest limitations

- The default embedding is a local hash model, not ONNX all-MiniLM.
- The agent is a deterministic tool sequence, not an LLM tool-choice loop.
- Some frontend views still rely on the browser journal for complete investigation results.
- The graph endpoint is not optimized for 1M transactions.
- k6 has not been run; the 1M benchmark used ApacheBench.
- The OTLP span exporter is not wired.
- Next.js 14 has known dependency advisories; a major upgrade is needed before public production.
- There is no real FIU-IND submission gateway.
- The audit chain is not externally anchored.
- These are demo controls, not a certified bank production system.

---

## 18. Suggested learning order

1. HTTP and REST.
2. Java basics: classes, records, generics, exceptions.
3. Spring Boot: controllers, services, dependency injection.
4. SQL and JPA: tables, joins, indexes, transactions.
5. Spring Security: authentication vs authorization, JWT, cookies.
6. React and TypeScript.
7. Next.js App Router.
8. Embeddings and vector search.
9. Rule engines and state machines.
10. Testing: unit, integration, contract, e2e.
11. Docker and CI/CD.

---

## 19. Glossary

| Term | Meaning |
| --- | --- |
| AML | Anti-Money Laundering |
| SAR / STR | Suspicious Activity / Transaction Report |
| FIU-IND | Financial Intelligence Unit - India |
| PMLA | Prevention of Money Laundering Act |
| KYC | Know Your Customer |
| PAN | Permanent Account Number |
| FATF | Financial Action Task Force |
| Structuring | Splitting transactions below a threshold |
| Smurfing | Many senders/accounts used to structure funds |
| Layering | Moving funds through layers to hide origin |
| Mule account | Account used to receive and forward criminal funds |
| RAG | Retrieval-Augmented Generation |
| Embedding | Numeric vector representing text meaning |
| Cosine similarity | Angle-based similarity between vectors |
| PGVector | PostgreSQL vector extension |
| JWT | Signed JSON access token |
| RBAC | Role-Based Access Control |
| Maker-checker | Two different people prepare and approve |
| SSE | Server-Sent Events |
| Idempotency | Repeating a request does not repeat its effect |
| Flyway | Versioned database migrations |
| JaCoCo | Java coverage tool |
| MSW | Mock Service Worker |
| Playwright | Browser end-to-end testing |
