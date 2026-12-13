# Risk Scoring

FinSAR AI uses a pluggable rule engine. Each `DetectionRule` evaluates an `AccountContext` and may emit zero or more `Alert` records. Every alert carries:

- `ruleId`
- `severity`
- `scoreContribution`
- human-readable title
- structured evidence (`Map<String, String>`)
- suggested `Typology`

The rules are Spring beans. Thresholds and score contributions are bound from `finsar.detection.*` through `DetectionProperties`, so they can be changed in `application.yml` or environment/configuration overrides without recompiling.

## Formula

```text
rawScore  = Σ alert.scoreContribution
riskScore = clamp(rawScore, 0, 99)
```

The risk score is therefore additive and fully explainable: every point in the dossier can be traced to a named rule and its evidence.

## Rule contributions

| Rule ID | Rule | Trigger | Contribution |
| --- | --- | --- | --- |
| `STRUCT-001` | Structuring | ≥ 3 credits between ₹45,000 and ₹49,999 in the burst window | 45 |
| `PASS-002` | Rapid pass-through | ≥ 90% of inflow leaves the account, with time-to-outflow between 1 and 15 minutes | 20 |
| `LAYER-003` | Layering | ≥ 3 inflows, ≥ 2 outflows and ≥ 5 unique counterparties | 30 + min(10, (counterparties − 5) × 2) |
| `INCOME-004` | Income mismatch | Inflow ≥ 5× declared monthly income | 25 |
| `XBORDER-005` | Cross-border exposure | ≥ 1 SWIFT/high-risk counterparty transaction | 6, or 12 when ≥ 3 |

Default thresholds are in `backend/src/main/resources/application.yml`.

## Typology selection

1. Any alert suggesting `SMURFING_STRUCTURING` wins.
2. Otherwise any alert suggesting `RAPID_LAYERING` wins.
3. Otherwise the case is classified `MULE_ACCOUNT`.

## Worked example: smurfing demo

For the seeded student account after the smurfing simulation:

```text
STRUCT-001   45   (5 structured credits of ₹49,500)
PASS-002     20   (98.99% pass-through in 6 minutes)
INCOME-004   25   (₹2,47,500 inflow = 49.5× ₹5,000 declared income)
XBORDER-005   6   (SWIFT outflow to an offshore beneficiary)
─────────────────
TOTAL         96
```

## Governance notes

- The weights are expert-configured demo calibration, not a statistically trained fraud model.
- Threshold changes should be reviewed by compliance and back-tested against labelled cases.
- Every alert and score contribution must remain reproducible from stored evidence.
- A production deployment should version the rule set and retain the configuration used for each SAR.
