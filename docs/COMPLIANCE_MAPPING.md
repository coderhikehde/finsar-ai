# Compliance Mapping

This maps implemented FinSAR AI features to common Indian AML/KYC obligations. It is an engineering aid, not legal advice or a certification.

| Requirement area | Reference | Implemented capability | Status / demo assumption |
| --- | --- | --- | --- |
| Suspicious transaction reporting | PMLA 2002, Section 12; PML Rules | Investigation produces a SAR dossier with narrative, evidence and legal citation; lifecycle supports approval and filing | Implemented workflow; no direct FIU-IND gateway |
| Record keeping | PMLA 2002, Section 12 | PostgreSQL persistence, investigation step audit trail, SAR export hash | Implemented; retention policy is deployment-specific |
| Customer identity / KYC | RBI Master Direction - KYC | Account holder, occupation, declared income, risk status, KYC tool | Demo profile only; no document verification |
| Structuring below PAN threshold | RBI KYC Section 4.2 | `StructuringRule` counts ₹45,000-₹49,999 credits; thresholds are configurable | Implemented rule, expert-calibrated |
| Enhanced due diligence | RBI KYC Section 38 | Risk categorisation, income mismatch, cross-border and layering rules | Implemented; not a certified customer-risk model |
| Beneficial ownership / wire transparency | FATF Recommendation 16 | `CrossBorderRule`, shell-company seed data, counterparty graph | Implemented indicator; no UBO registry lookup |
| Mule / rapid pass-through | FATF Recommendation 20, IO 7.1 | `RapidPassThroughRule`, retention/inflow-outflow metrics | Implemented |
| Four-eyes approval | Internal control / RBI expectations | Maker-checker on SAR approval/file and freeze approval | Implemented |
| Auditability | PMLA / internal control | Hash-chained audit log, SAR transitions, investigation steps | Implemented; external anchoring not yet |
| Data minimisation before AI | Privacy / outsourcing controls | PAN, Aadhaar, phone and email redaction before LLM calls | Implemented regex redaction; DLP review still required |
| Access control | Internal control | JWT, refresh cookies, BCrypt, role-based method security | Implemented; MFA not yet |
| SAR integrity | FIU-IND submission quality | SHA-256 document hash, generated-at timestamp, JSON/PDF export | Implemented; not an official FIU-IND schema certification |

## Explicit demo assumptions

- The reporting entity is fictional ("FinSAR AI Demo Bank").
- The SAR format is FIU-IND-inspired, not a guaranteed official schema.
- Regulatory citations are a curated demo corpus; they must be validated by compliance before real use.
- Risk weights are expert-configured, not statistically trained or back-tested on labelled cases.
- There is no direct submission to the FIU-IND portal.
- The audit chain is not anchored in an external WORM store.
- No PAN/Aadhaar verification service is integrated.
