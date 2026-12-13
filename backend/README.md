# FinSAR AI Backend

Spring Boot 3.3.5 / Java 21 backend for the autonomous AML and SAR investigation engine.

## Run

```bash
docker compose up -d --wait postgres
cd backend
mvn spring-boot:run
```

PostgreSQL 16 + PGVector is the default runtime database. Flyway creates the schema and seeds the demo data on first start. The API starts on `http://localhost:8080`.

`DATABASE_URL`, `DATABASE_USER` and `DATABASE_PASSWORD` override the connection defaults. H2 is test-only and is configured in `src/test/resources/application-test.yml`.

## Optional LLM synthesis

Set `OPENAI_API_KEY` or `GROQ_API_KEY` before starting the backend. If no key is present, or the provider is unreachable/invalid, the engine automatically uses its deterministic SAR narrative synthesizer. The demo never fails because of an LLM outage.

## API

All business endpoints require a JWT except authentication and health/docs.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/login` | Issue access token + rotating refresh cookie |
| POST | `/api/auth/refresh` | Rotate refresh token |
| POST | `/api/auth/logout` | Revoke refresh token and clear cookie |
| GET | `/api/aml/accounts` | Accounts, recent transaction stream, system status |
| POST | `/api/aml/simulate/SMURFING` | Inject 5 × ₹49,500 structured credits + ₹2,45,000 outflow |
| POST | `/api/aml/simulate/LAYERING` | Inject cross-border shell layering into #88310 |
| POST | `/api/aml/investigate/{accountNumber}` | Run rules + Spring AI tools + PGVector RAG + SAR synthesis |
| POST | `/api/v1/transactions` | Idempotent single transaction ingestion |
| POST | `/api/v1/transactions/batch` | Idempotent batch ingestion (max 1000) |
| GET | `/api/v1/graph/account/{id}?depth=3` | Money-flow graph, hubs, rings and cycles |
| GET | `/api/v1/graph/path?source=&sink=` | Shortest directed path |
| GET | `/api/v1/investigations/{id}/stream` | SSE stream of persisted agent steps |
| GET | `/api/v1/sars/{id}/timeline` | SAR lifecycle timeline |
| POST | `/api/v1/sars/{id}/{submit\|escalate\|approve\|reject\|file}` | Maker-checker lifecycle actions |
| GET | `/api/v1/sars/{id}/export?format=pdf\|json` | FIU-IND-style export with document hash |
| GET/POST | `/api/v1/freeze-requests` | List/create second-approval freeze requests |
| POST | `/api/v1/freeze-requests/{id}/approve\|reject` | Compliance/admin decision |
| GET | `/api/v1/audit` | Filtered audit log (compliance/admin) |
| GET | `/api/v1/audit/verify` | Verify the hash chain |
| GET | `/api/v1/admin/users` | User administration (admin) |

Swagger UI is at `/swagger-ui.html`; the exported contract is `docs/openapi.json`.

Database health:

```bash
docker compose ps postgres
docker exec finsar-postgres psql -U finsar -d finsar -c "SELECT version, description, success FROM flyway_schema_history ORDER BY installed_rank;"
```
