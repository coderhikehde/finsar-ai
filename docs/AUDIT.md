# Repository Audit

Date: 2026-12-13

Method: build/lint/test runs, dependency audit, source search for TODOs and hardcoded credentials, review of API/error behavior, and a check of documentation claims against the implementation.

## Verification results

| Check | Result |
| --- | --- |
| `cd backend && mvn verify` | Passed, 26 tests, JaCoCo gate passed |
| `cd frontend && npm run lint` | Passed, no warnings |
| `cd frontend && npx tsc --noEmit` | Passed |
| `cd frontend && npm run build` | Passed, 16 routes + middleware |
| `cd frontend && npm test` | Passed, 40 tests in 7 files |
| `cd frontend && npm run test:e2e` | Passed, 1 Playwright critical journey |
| Backend Docker image build | Passed |
| `docker compose config -q` | Passed |
| `npm audit --omit=dev` | **2 vulnerabilities (1 high, 1 critical)**, both in the Next.js dependency tree |

## Prioritized findings

### High

1. **Next.js 14 dependency advisories.**
   - Evidence: `npm audit --omit=dev` reports a critical and a high advisory in `next`, with the available non-breaking fix limited to the latest Next 14 patch we already use.
   - Impact: the fixed versions require a major Next.js upgrade.
   - Status: **Open / accepted demo risk.** The project contract specifies Next.js 14. Upgrade to a supported Next.js release before public deployment.

2. **No committed frontend test suite at the start of the audit.**
   - Evidence: no Vitest/Playwright configuration existed.
   - Impact: frontend behavior was verified externally but not reproducible in CI.
   - Fix: Vitest + RTL + MSW (40 tests) and a Playwright critical journey.
   - Status: **Fixed.**

### Medium

3. **Unknown paths returned HTTP 500.**
   - Evidence: `NoResourceFoundException` was swallowed by the generic exception handler.
   - Fix: dedicated 404 `ProblemDetail` handler.
   - Status: **Fixed.**

4. **A zero-risk investigation still produced a SAR and was labelled `MULE_ACCOUNT`.**
   - Evidence: the benign demo scenario returned risk 0 with a mule typology.
   - Fix: added `Typology.NO_SUSPICION`; the detection engine returns it when no rule fires.
   - Status: **Partially fixed.** The API still creates a SAR row for a no-suspicion result; suppressing that requires an API contract change.

5. **JaCoCo gate covers only the detection-rule bundle and SAR lifecycle.**
   - Evidence: `jacoco-maven-plugin` includes those classes only.
   - Impact: the 80% gate is meaningful but does not cover all domain/application code.
   - Status: **Open.** Extending the gate requires substantially more service tests.

6. **1M-transaction performance test.**
   - Evidence: `docs/PERFORMANCE.md` now records a 1M-row PostgreSQL run: account feed 92 ms p95, paginated account transactions 708 ms p95.
   - Remaining: k6 and the graph endpoint at 1M are still open; the graph loads the full transaction table.
   - Status: **Partially fixed.**

7. **No OTLP span exporter wired.**
   - Evidence: Micrometer/OpenTelemetry bridge, trace IDs, metrics and trace headers exist; the exporter was removed to avoid failed exports without a collector.
   - Status: **Open / deployment decision.** Add a collector and exporter in the target environment.

8. **Refresh-token reuse detection is not implemented.**
   - Evidence: refresh tokens rotate and old tokens are revoked, but reuse of a revoked token does not revoke the token family.
   - Status: **Open.** Acceptable for a demo, not for a bank deployment.

9. **Login rate limiting is in-memory and per instance.**
   - Evidence: `LoginRateLimiter` uses a `ConcurrentHashMap`.
   - Status: **Open / documented.** Use Redis or a gateway limiter for multi-instance deployments.

10. **Development database credentials are in `docker-compose.yml`.**
    - Evidence: local PostgreSQL user/password defaults are `finsar`.
    - Impact: demo-only convenience, not a production secret.
    - Status: **Accepted demo risk.** Production must inject credentials through the deployment environment.

11. **Several frontend views were derived because list APIs were missing.**
    - Evidence: alerts, SAR register, regulations and account transactions now use live `/api/v1` endpoints.
    - Remaining: the investigation case page still uses the browser journal for the complete agent result.
    - Status: **Partially fixed / honestly labelled.**

12. **Typed TypeScript client not generated from OpenAPI.**
    - Evidence: `openapi-typescript` now generates `frontend/lib/api-schema.ts`; `openapi-fetch` is used for the server-backed query endpoints.
    - Remaining: some legacy wrappers still use the hand-written request helper.
    - Status: **Partially fixed.**

### Low

- Swagger UI and the Prometheus endpoint are publicly reachable in the demo. Restrict them at the network/gateway layer in production.
- `.legacy/` and the older LaborLink directories remain in the workspace by design; they are not part of the FinSAR build.
- H2 remains a test dependency; the runtime database is PostgreSQL.
- Demo users share one password. Rotate it and add MFA before exposing a public instance.
- The audit hash chain is stored in the same database it protects; external anchoring is not implemented.

## Documentation claim check

- README performance numbers: match `docs/PERFORMANCE.md`.
- RAG hit@3: matches `docs/RAG_EVAL.md`.
- Test count: matches the current Surefire reports.
- The README explicitly says the 1M load test has not run and does not claim it.
- No claim of a live public deployment or FIU-IND certification is made.
