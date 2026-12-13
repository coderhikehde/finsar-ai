# CLAUDE.md

FinSAR AI is an autonomous Anti-Money Laundering (AML) and Suspicious Activity Report (SAR) investigation platform. This file is the working contract for every change in this repository. Read it before editing code.

## Scope

The FinSAR AI product lives in:

- `backend/` - Spring Boot 3.3.5 / Java 21 REST API and investigation engine.
- `frontend/` - Next.js 14 App Router / TypeScript / Tailwind CSS command center.
- `docker-compose.yml` - PostgreSQL 16 with PGVector.
- `infra/postgres/init.sql` - PGVector extension and regulatory embedding table.
- `FINSAR.md`, `backend/README.md`, `frontend/README.md` - product and run documentation.

The root also contains older, unrelated LaborLink project directories and an archived Vite frontend at `.legacy/frontend-laborlink`. Do not modify or delete those unless the task explicitly concerns them. `.legacy/` is an archive, not part of the FinSAR build.

## Architecture Overview

The backend is a layered Spring Boot application:

1. **Web/API** - `com.finsar.web`: REST controllers and the global exception handler.
2. **Application/service** - `com.finsar.service`: investigation orchestration, simulation, RAG, optional LLM synthesis, DTO mapping and Spring AI tool methods.
3. **Domain** - `com.finsar.domain`: JPA entities `Account`, `Transaction`, `SARReport`.
4. **Infrastructure** - `com.finsar.repository`: Spring Data JPA repositories; `com.finsar.config`: startup seeding.
5. **Contracts** - `com.finsar.dto.AmlDtos`: immutable Java record DTOs returned by the API.

The investigation flow is:

1. Load an account and its KYC profile.
2. Calculate deterministic velocity/structuring metrics over a rolling 10-minute burst window.
3. Classify the typology and rank RBI/FATF clauses with the local vector RAG index.
4. Compute a documented risk score and audited SQL evidence.
5. Optionally ask an OpenAI/Groq-compatible provider for a narrative; otherwise use the deterministic FIU-IND narrative.
6. Persist a SAR report and return the SAR, agent logs and money-flow graph.

The frontend is a client-rendered App Router page that calls the backend REST API and presents the account stream, money-flow graph, agent execution terminal, SAR dossier, freeze action and printable export modal.

## Data and Persistence

- Default backend runtime: PostgreSQL 16 with PGVector (`jdbc:postgresql://localhost:5432/finsar`).
- H2 is test-only (`src/test/resources/application-test.yml`).
- Flyway owns the schema: `V1__init_schema.sql`, `V2__seed_demo_data.sql`, `V3__indexes.sql`. `spring.jpa.hibernate.ddl-auto` is `validate`.
- PGVector is provisioned by `docker-compose.yml` plus `infra/postgres/init.sql`, but the current RAG implementation uses a deterministic in-memory vector index.
- JPA entities must never be returned directly from controllers. Map them to records in `AmlDtos`.
- Money is represented with `BigDecimal`, never `double`.
- Entities inherit JPA audit fields (`created_at`, `updated_at`, `created_by`) from `AuditableEntity`.

## Run Commands

Backend (PostgreSQL + PGVector):

```bash
docker compose up -d --wait postgres
cd backend
mvn spring-boot:run
```

Frontend:

```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

The frontend API base is `NEXT_PUBLIC_API_URL`, defaulting to `http://localhost:8080`.

## Build and Test Commands

Backend:

```bash
cd backend
mvn test
mvn -DskipTests package
```

Frontend:

```bash
cd frontend
npm run build
```

There is currently no frontend test runner configured. Do not claim frontend tests exist until a test framework and tests are added. When a test command is introduced, it becomes part of the definition of done.

## Coding Standards

### General

- Follow SOLID principles and keep responsibilities explicit.
- Prefer constructor injection. Never use field injection.
- Keep controllers thin: HTTP mapping, validation and status codes only. Business logic belongs in application/domain services.
- Do not expose JPA entities in the API. Use immutable Java records in the DTO layer.
- Use `BigDecimal` with an explicit scale for money. Never use floating point for financial amounts.
- Replace magic strings with enums or typed value objects when a concept has a fixed set of values.
- No hardcoded secrets, API keys or credentials in the repository. Use environment variables.
- No placeholder TODOs, dead code or unimplemented branches in committed code.
- Keep existing API paths stable unless the task explicitly authorizes a versioned migration.

### Backend

- Package by layer under `com.finsar` until a deliberate architecture change is requested.
- Use `@Transactional` on state-changing service methods and read-only transactions for read paths.
- Validate request payloads at the API boundary.
- Return structured errors from the global exception handler, never raw stack traces.
- Add unit tests for every new rule, score calculation or state transition.
- Preserve deterministic behavior where the demo relies on it.

### Frontend

- TypeScript strict mode is required. Avoid `any`.
- Keep shared API contracts in `frontend/types/aml.ts` and API calls in `frontend/lib/api.ts`.
- Use one shared INR/date formatter instead of duplicating formatting logic.
- Keep components focused and accessible: semantic HTML, labels, focus states and keyboard support.
- Do not fake backend state in the UI. Surface loading, empty and error states honestly.

### Git

- Use small, conventional commits, for example `feat(backend): add structuring rule` or `fix(frontend): correct SAR gauge`.
- Do not commit generated build output (`backend/target`, `frontend/.next`, `node_modules`).

## Definition of Done

A change is done only when:

- Backend `mvn test` passes and `mvn -DskipTests package` succeeds.
- Frontend `npm run build` succeeds; `npm run lint` and frontend tests pass once those scripts are configured.
- New business logic has tests, including boundary cases where relevant.
- No TODO/FIXME/placeholder text or dead code remains.
- API changes are reflected in DTOs, TypeScript types and documentation.
- Relevant docs (`FINSAR.md`, `backend/README.md`, `frontend/README.md`, `CLAUDE.md` or `docs/`) are updated.
- Existing endpoints and demo flows still work against a running backend.
- No secrets, generated artifacts or unrelated LaborLink files are included in the change.

## Current Known Gaps

These are intentionally acknowledged, not silently assumed to work:

- The UI is functional but visually dense and pending a banking-grade redesign.
- Authentication, authorization and maker-checker approval are not implemented yet.
- RAG uses a deterministic local vector index; PGVector is provisioned but not the active store.
- There is no frontend test runner or end-to-end test suite yet.
- The LLM narrative path is optional and falls back deterministically when no valid provider is available.
