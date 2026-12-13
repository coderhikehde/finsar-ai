# Security Model

FinSAR AI handles financial transaction records, KYC attributes and suspicious activity reports. This document records the threat model and the controls currently implemented in the demo.

## Assets

- Customer identity and KYC data
- Transaction records and counterparties
- SAR narratives, evidence and regulatory citations
- User credentials, access tokens and refresh tokens
- Audit-log integrity
- Freeze/approval authority

## Trust boundaries

1. Browser to Next.js frontend
2. Browser to Spring Boot REST API
3. Spring Boot to PostgreSQL/PGVector
4. Spring Boot to optional external LLM/embedding providers
5. Docker host to application containers

## STRIDE threat model

| Threat | Example | Mitigation in this repo | Residual risk |
| --- | --- | --- | --- |
| **Spoofing** | Stolen password or forged access token | BCrypt password hashes, signed JWTs, short access-token lifetime, rotating refresh tokens stored hashed in PostgreSQL | No MFA yet; demo credentials are shared by role |
| **Tampering** | Editing a SAR or audit row directly in the database | SAR state machine, maker-checker, hash-chained append-only audit log, `/api/v1/audit/verify` | A database superuser can rewrite the whole chain; production needs WORM storage or an external anchor |
| **Repudiation** | An approver denies approving a freeze | Every transition records actor, timestamp, comment and audit entry | Audit writes are best-effort if the append itself fails |
| **Information disclosure** | PII leaves the bank to an LLM provider | PAN/Aadhaar/phone/email redaction before provider calls; grounding validator; secrets only in environment variables | LLM provider retention policy is outside this repo |
| **Denial of service** | Huge ingestion payloads or login brute force | Bounded ingestion queue, request-size limit, login rate limiter, CORS lock-down | No WAF or distributed rate limiter yet |
| **Elevation of privilege** | Analyst approves their own SAR or freeze | Method-level RBAC, maker-checker on SAR approval/file and freeze approval, approver cannot be author/requester | Admin is intentionally powerful; production should separate admin from compliance duties |
| **Cross-site scripting** | Malicious counterparty name rendered in the UI | React escaping by default, strict TypeScript, no `dangerouslySetInnerHTML` | Frontend CSP is a Next.js deployment concern |
| **Cross-site request forgery** | Browser sends refresh cookie without consent | Refresh cookie is `HttpOnly` + `SameSite=Strict`, API access tokens are bearer tokens, CORS is origin-restricted | CSRF is disabled for stateless bearer APIs; the refresh endpoint relies on SameSite |
| **Insecure direct object reference** | Analyst reads another case by guessing an id | All SAR/audit/admin endpoints require authentication; audit is restricted to compliance/admin | Per-case ownership is not yet enforced |

## Implemented controls

- Spring Security with JWT access tokens and rotating refresh tokens
- Four roles: `ANALYST`, `SENIOR_ANALYST`, `COMPLIANCE_OFFICER`, `ADMIN`
- Method-level authorization on sensitive endpoints
- Maker-checker for SAR approval/file and account-freeze approval
- Login rate limiting (5 attempts per 5 minutes per IP/username key)
- BCrypt(12) password hashing
- CORS restricted to configured origins with credentials enabled
- CSP, frame denial, HSTS and standard Spring Security headers
- Request body limit (default 5 MB) plus Tomcat header/swallow limits
- Problem Details error responses with trace IDs
- PII redaction before external LLM calls
- Narrative grounding check against structured evidence
- Hash-chained audit log with verification endpoint
- No API keys or credentials committed to the repository; `.env` is ignored

## Required production configuration

```bash
JWT_SECRET=<at least 32 random characters>
DEMO_PASSWORD=<strong demo password>
CORS_ALLOWED_ORIGINS=https://your-frontend.example
COOKIE_SECURE=true
```

Use TLS at the edge. Do not run the demo credentials in a public environment. Rotate the LLM and database credentials, enable PostgreSQL backups and restrict network access to the database.

## Known demo assumptions

- The local LLM/embedding fallbacks exist so the demo works without external services.
- The audit chain is stored in the same PostgreSQL database it protects; an external timestamp/anchor is not implemented.
- Rate limiting is in-memory and therefore per instance.
- The refresh cookie is scoped to `/api/auth` and marked `Secure` only when `COOKIE_SECURE=true`.
