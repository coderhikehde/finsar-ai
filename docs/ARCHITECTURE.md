# Architecture

FinSAR AI is an AML investigation and SAR drafting platform. It combines deterministic financial rules, a Spring AI tool surface, hybrid regulatory retrieval and an optional LLM narrative layer with a mandatory deterministic fallback.

## C4 Level 1 - System context

```mermaid
C4Context
    title FinSAR AI - system context
    Person(analyst, "AML Analyst", "Investigates alerts and drafts SARs")
    Person(officer, "Compliance Officer", "Approves, rejects and files SARs; approves freezes")
    System(finsar, "FinSAR AI", "Detection, investigation, evidence, SAR lifecycle")
    System_Ext(core, "Bank core / transaction feed", "Account and transaction records")
    System_Ext(fiu, "FIU-IND", "Receives suspicious activity reports")
    System_Ext(llm, "LLM provider", "Optional OpenAI/Groq-compatible narrative synthesis")

    Rel(analyst, finsar, "Reviews cases, runs investigations")
    Rel(officer, finsar, "Approves and files reports")
    Rel(core, finsar, "Ingests transactions")
    Rel(finsar, fiu, "Exports SAR dossier for filing")
    Rel(finsar, llm, "Sends redacted prompts when configured")
```

## C4 Level 2 - Containers

```mermaid
C4Container
    title FinSAR AI - containers
    Person(user, "AML user", "Analyst / senior analyst / compliance / admin")
    Container(spa, "Next.js frontend", "Next.js 14, TypeScript, Tailwind", "Login, dashboard, cases, graph, SAR review")
    Container(api, "Spring Boot API", "Java 21, Spring Boot 3", "REST, SSE, rules, RAG, SAR lifecycle, security")
    ContainerDb(db, "PostgreSQL + PGVector", "PostgreSQL 16, pgvector", "Accounts, transactions, SARs, audit, regulatory chunks")
    Container(obs, "Observability", "Prometheus + Grafana", "Metrics and dashboards")
    System_Ext(llm, "LLM provider", "Optional")
    System_Ext(fiu, "FIU-IND", "Regulator")

    Rel(user, spa, "Uses over HTTPS")
    Rel(spa, api, "JSON / SSE, JWT + refresh cookie")
    Rel(api, db, "JDBC / JPA / JdbcTemplate")
    Rel(api, llm, "Redacted prompt (optional)")
    Rel(api, obs, "Micrometer / Prometheus")
    Rel(api, fiu, "SAR export (manual filing)")
```

## Backend layering

| Layer | Package | Responsibility |
| --- | --- | --- |
| API | `com.finsar.api` | Controllers, request/response records, Problem Details |
| Application | `com.finsar.application` | Investigation, detection orchestration, RAG, ingestion, auth use cases |
| Domain | `com.finsar.domain` | JPA entities, enums, SAR lifecycle, alerts, audit |
| Infrastructure | `com.finsar.infrastructure` | JPA repositories, PGVector store, LLM adapter, security, config, observability |

Controllers do not contain business logic and never return JPA entities directly.

## Investigation sequence

```mermaid
sequenceDiagram
    autonumber
    actor U as Analyst
    participant F as Next.js UI
    participant C as AMLController
    participant I as InvestigationService
    participant T as AMLInvestigationTools
    participant D as DetectionEngine
    participant R as PGVector store
    participant L as LLM adapter
    participant S as SAR repository

    U->>F: Run investigation on #10294
    F->>C: POST /api/aml/investigate/10294 (Bearer JWT)
    C->>I: investigate(10294)
    I->>I: Create InvestigationRun (UUID)
    I->>T: getAccountKYCProfile
    I->>T: getTransactionHistory
    I->>T: calculateVelocityMetrics
    I->>D: evaluate(AccountContext)
    D-->>I: Alerts + weighted risk score + typology
    I->>T: runGraphAnalysis
    I->>T: retrieveRegulations
    T->>R: embedding + hybrid SQL search
    R-->>T: ranked RBI/FATF chunks
    I->>T: getPriorSars
    I->>L: Synthesize narrative (PII redacted)
    L-->>I: narrative or deterministic fallback
    I->>I: Ground narrative against evidence
    I->>S: Persist SAR (DRAFT)
    S-->>I: SAR id/reference
    I-->>C: InvestigationResultDto
    C-->>F: SAR, metrics, evidence, logs, graph
    F-->>U: Dossier + lifecycle actions
```

Agent steps are persisted in `investigation_steps` with tool name, arguments, result hash, latency and timestamp. `GET /api/v1/investigations/{id}/stream` replays or tails those steps over SSE.

## Detection and scoring

`DetectionEngine` executes all `DetectionRule` beans. Each rule emits zero or more `Alert` records with structured evidence. The final score is the capped sum of alert contributions. See `docs/RISK_SCORING.md`.

## Retrieval-augmented generation

- Source documents live in `backend/src/main/resources/regulations/*.md`.
- Chunks are embedded through the Spring AI `EmbeddingModel` interface. The default is a deterministic offline hashed embedding; OpenAI embeddings are an option.
- `regulatory_chunks` stores content, metadata and a `vector(1536)` embedding.
- Retrieval combines cosine distance with PostgreSQL full-text rank.
- Every SAR clause is copied from a retrieved chunk, preserving source and section.

## Security boundaries

- JWT access tokens, rotating refresh cookies, BCrypt passwords and RBAC.
- Maker-checker for SAR approval/filing and freeze approval.
- Hash-chained audit log.
- PII redaction before external LLM calls.
- CORS allow-list and security headers.
- See `docs/SECURITY.md`.

## Operational assumptions

The repository is a demonstration/reference implementation, not a certified FIU-IND filing system. It does not include a direct FIU-IND gateway, production HSM, MFA, WORM audit storage or a fully trained fraud model. Those are called out in the compliance mapping.
