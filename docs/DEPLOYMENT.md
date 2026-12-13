# Deployment

## Current live deployment

- Frontend (Render): https://finsar-frontend.onrender.com
- Backend (Render): https://finsar-backend.onrender.com
- Database (Neon PostgreSQL + PGVector): managed by the deployment environment
- API docs: https://finsar-backend.onrender.com/swagger-ui.html

The Render free tier cold-starts after inactivity. The backend has been observed taking several minutes to wake.

## Alternative deployment reference

The project is deployable to other free-tier-friendly services as described below.

## Topology

```text
Browser
  └── Next.js frontend (Vercel)
        └── Spring Boot backend (Render / Railway / Fly.io)
              ├── PostgreSQL + PGVector (Neon / Supabase)
              └── optional LLM provider (OpenAI / Groq)
```

## 1. Database

Provision PostgreSQL with the `vector` extension enabled:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

Copy the connection details into the backend environment:

```bash
DATABASE_URL=jdbc:postgresql://<host>:5432/<database>?sslmode=require
DATABASE_USER=<user>
DATABASE_PASSWORD=<password>
```

Flyway applies the schema automatically on backend startup.

## 2. Backend

Use `backend/Dockerfile` or `deploy/render.yaml`.

Required environment:

```bash
JWT_SECRET=<at least 32 random characters>
DEMO_PASSWORD=<strong demo password>
CORS_ALLOWED_ORIGINS=https://<your-vercel-app>
COOKIE_SECURE=true
DEMO_MODE=true
DATABASE_URL=...
DATABASE_USER=...
DATABASE_PASSWORD=...
```

`DEMO_MODE=true` enables the synthetic-data banner, read-only demo users and the ADMIN scenario-reset endpoint. Per-IP limits default to login 5/min, API 120/min and investigation runs 5/hour (`RATE_LIMIT_*` overrides).

Optional LLM keys: `OPENAI_API_KEY`, `GROQ_API_KEY`.

Health check: `GET /health` or `GET /actuator/health`.

## 3. Frontend

Deploy `frontend/` to Vercel with root directory `frontend`. Configure:

```bash
NEXT_PUBLIC_API_URL=https://<your-backend-host>
```

`deploy/vercel.json` is a reference configuration; place it at the frontend project root if you want Vercel to use it.

## 4. Demo credentials

The backend seeds one user per role when `DEMO_PASSWORD` is set:

| Username | Role |
| --- | --- |
| `analyst` | ANALYST |
| `senior` | SENIOR_ANALYST |
| `compliance` | COMPLIANCE_OFFICER |
| `admin` | ADMIN |

Use the value of `DEMO_PASSWORD` for all four demo users. Change it for any public demo and never publish the production value.

## 5. Verification

```bash
curl https://<backend-host>/health
curl -I https://<frontend-host>/
```

Open the frontend, log in as `analyst`, run the smurfing simulation, and confirm a SAR is generated. Approve it as `compliance`.
