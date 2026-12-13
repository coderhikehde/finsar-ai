# FinSAR AI Frontend

Next.js 14 App Router / TypeScript / Tailwind CSS compliance console for the
FinSAR AML engine. The design system is documented in [DESIGN.md](./DESIGN.md).

## Run

```bash
cd frontend
npm install
cp .env.local.example .env.local   # point NEXT_PUBLIC_API_URL at the backend
npm run dev
```

Open `http://localhost:3000`. The backend URL defaults to `http://localhost:8080`
and is overridden with `NEXT_PUBLIC_API_URL`.

Build and lint:

```bash
npm run lint
npm run build
```

## Testing

Unit and component tests use **Vitest**, **React Testing Library**, **jsdom** and
**MSW** for API mocking:

```bash
npm test          # single run
npm run test:watch
```

Test files live next to the code they cover (`*.test.ts` / `*.test.tsx`) with
shared fixtures, MSW handlers and render helpers in `test/`.

The critical compliance journey is covered with **Playwright**:

```bash
npm run test:e2e
```

`playwright.config.ts` starts the Next dev server on port 3210 and the spec in
`e2e/` intercepts every `/api` request with deterministic fixtures, so the
journey (login → alert → investigation → narrative → SAR submission) does not
require a running backend. The config uses the locally installed Chrome channel
(`channel: "chrome"`) instead of downloading a browser.

## Demo sign-in

The backend seeds four RBAC users when `DEMO_PASSWORD` is configured:

| Username | Role |
| --- | --- |
| `analyst` | Analyst |
| `senior` | Senior Analyst |
| `compliance` | Compliance Officer |
| `admin` | Administrator |

Use the demo password configured on the backend. Optionally set
`NEXT_PUBLIC_DEMO_PASSWORD` locally to show a hint on the login page; never set
it in a public deployment.

## Routes

| Route | Purpose |
| --- | --- |
| `/login` | Split-panel bank login |
| `/dashboard` | KPIs, signal trend, typology mix, risk bands, attention list |
| `/alerts` | Derived triage queue with saved views and CSV export |
| `/cases` | Investigation journal |
| `/cases/[id]` | Case file: overview, transactions, network, evidence, SSE trail, narrative, audit |
| `/accounts` | Account portfolio and demo simulations |
| `/accounts/[id]` | Account 360: KYC, income comparison, transactions, counterparties, freezes |
| `/transactions` | Filterable feed explorer with burst-window highlighting |
| `/network` | React Flow money-flow graph |
| `/regulations` | Clauses retrieved across saved cases |
| `/reports` | SAR list and freeze-request approvals |
| `/reports/[id]` | SAR lifecycle, maker-checker panel, PDF preview and exports |
| `/audit` | Hash-chained audit log (compliance/admin) |
| `/settings` | Profile, appearance, session, browser storage, user admin (admin) |

## Authentication

- `POST /api/auth/login` returns a short-lived access token (held in memory and
  `sessionStorage`) and sets an httpOnly refresh cookie.
- Requests include `credentials: "include"` only for the auth endpoints; the
  refresh cookie rotates the access token automatically before expiry.
- `middleware.ts` protects the app route group using a non-sensitive session
  hint cookie. The real token is revalidated by `AuthProvider` against the API.
- Sessions warn before access-token expiry and after 28 minutes of inactivity
  (30-minute idle limit).

## Notes and limits

- Alerts, the SAR register, regulations and account transactions come from the
  live `/api/v1` query endpoints.
- Investigation files still use the browser journal for the full agent result;
  the server SAR register is shown alongside it.
- Transaction explorer views use the recent feed from `/api/aml/accounts`; the
  Account 360 page uses the paginated per-account endpoint.
- Bulk alert assignment is disabled because the backend does not expose an
  assignment mutation.
- Narrative edits stay in the browser; there is no narrative persistence
  endpoint.
- Unit/component coverage is focused on shared formatting, derivation, table
  and auth utilities plus one MSW-backed page; it is not a full suite.
- The Playwright journey runs against a mocked API for determinism, not the live
  backend.
