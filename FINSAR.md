# FinSAR AI

Autonomous Anti-Money Laundering (AML) and Suspicious Activity Report (SAR) investigation engine.

```
/backend    Java 21 · Spring Boot 3.3 · Spring Web/Data JPA · Spring AI tool contract
/frontend   Next.js 14 App Router · TypeScript · Tailwind CSS · framer-motion · lucide-react
docker-compose.yml   PostgreSQL 16 with PGVector
```

## What the demo proves

- **Deterministic rule engine**: a 10-minute burst window calculates structured credits between ₹45,000 and ₹49,999, inflow-to-declared-income multiple, time-to-outflow and retention percentage.
- **Spring AI tool surface**: `getAccountKYCProfile`, `calculateVelocityAndStructuringMetrics`, and `retrieveRelevantRbiRegulations` are annotated `@Tool` methods backed by real database queries.
- **RAG**: five RBI Master Direction / FATF clauses are indexed with a deterministic local vector embedding and cosine ranking. The Docker Compose database includes PGVector for a production vector store.
- **LLM synthesis with a hard fallback**: if `OPENAI_API_KEY` or `GROQ_API_KEY` is configured, an OpenAI-compatible narrative is requested. Any missing key, timeout, invalid key or network error falls back to a deterministic FIU-IND narrative. The demo never crashes.
- **Statutory dossier**: risk score, typology, cited clause, SQL evidence, narrative and freeze/export actions are produced end-to-end.

## Run

PostgreSQL + PGVector:

```bash
docker compose up -d --wait postgres
```

Backend:

```bash
cd backend
mvn spring-boot:run
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

The full stack can also run in containers:

```bash
docker compose up --build
```

H2 is retained only for fast backend tests.

## Demo sequence

1. Open `http://localhost:3000`.
2. Click **Simulate ₹2.47L Smurfing Attack**.
3. The UI calls `POST /api/aml/simulate/SMURFING` and automatically calls `POST /api/aml/investigate/10294`.
4. Inspect the live transaction stream, money-flow graph, Spring AI terminal, and generated SAR dossier.
5. Freeze the account and export the official FIU-IND report.

The original Vite/LaborLink frontend that occupied `/frontend` was preserved at `.legacy/frontend-laborlink` rather than deleted.
