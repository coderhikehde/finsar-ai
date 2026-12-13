#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:8080}"
USERNAME="${AML_USERNAME:-analyst}"
PASSWORD="${DEMO_PASSWORD:-${AML_PASSWORD:-}}"

if ! command -v jq >/dev/null 2>&1; then
  echo "jq is required" >&2
  exit 1
fi

if [[ -z "$PASSWORD" ]]; then
  echo "Set DEMO_PASSWORD (or AML_PASSWORD) before running this script." >&2
  exit 1
fi

echo "FinSAR AI demo scenarios against $BASE_URL"
LOGIN="$(curl -fsS -X POST "$BASE_URL/api/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"username\":\"$USERNAME\",\"password\":\"$PASSWORD\"}")"
TOKEN="$(jq -r '.accessToken' <<<"$LOGIN")"
AUTH=(-H "Authorization: Bearer $TOKEN")

echo
echo "1) Smurfing: 5 x ₹49,500 + consolidated offshore outflow"
curl -fsS -X POST "$BASE_URL/api/aml/simulate/SMURFING" "${AUTH[@]}" >/dev/null
curl -fsS -X POST "$BASE_URL/api/aml/investigate/10294" "${AUTH[@]}" \
  | jq '{account: .accountNumber, riskScore: .sarReport.riskScore, typology: .sarReport.typology, sar: .sarReport.referenceNumber, incomeMultiple: .metrics.incomeMultiple, retentionMinutes: .metrics.timeToOutflowMinutes}'

echo
echo "2) Layering: cross-border shell inflows and rapid onward transfers"
curl -fsS -X POST "$BASE_URL/api/aml/simulate/LAYERING" "${AUTH[@]}" >/dev/null
curl -fsS -X POST "$BASE_URL/api/aml/investigate/88310" "${AUTH[@]}" \
  | jq '{account: .accountNumber, riskScore: .sarReport.riskScore, typology: .sarReport.typology, sar: .sarReport.referenceNumber, inflow: .metrics.totalInflow, crossBorderTransactions: .metrics.crossBorderTransactions}'

echo
echo "3) Benign false-positive comparison: salaried engineer"
curl -fsS -X POST "$BASE_URL/api/aml/investigate/44912" "${AUTH[@]}" \
  | jq '{account: .accountNumber, riskScore: .sarReport.riskScore, typology: .sarReport.typology, sar: .sarReport.referenceNumber}'

echo
echo "Done. Open the frontend to review the cases and SAR lifecycle."
