#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

# Preferred in demo deployments: reseed the three scenarios through the API.
# Requires BASE_URL and DEMO_PASSWORD (and the ADMIN demo user).
if [[ -n "${BASE_URL:-}" && -n "${DEMO_PASSWORD:-}" ]]; then
  if ! command -v jq >/dev/null 2>&1; then
    echo "jq is required for the API reset" >&2
    exit 1
  fi
  LOGIN="$(curl -fsS -X POST "$BASE_URL/api/auth/login" \
    -H 'Content-Type: application/json' \
    -d "{\"username\":\"admin\",\"password\":\"$DEMO_PASSWORD\"}")"
  TOKEN="$(jq -r '.accessToken' <<<"$LOGIN")"
  curl -fsS -X POST "$BASE_URL/api/v1/admin/demo/reset" \
    -H "Authorization: Bearer $TOKEN" | jq '{status, message, scenarios}'
  echo
  echo "Demo scenarios reseeded through the API."
  exit 0
fi

if [[ "${CONFIRM:-}" != "yes" ]]; then
  cat <<'EOF'
Reset the demo to a known state.

API reset (demo deployment or local backend):
  BASE_URL=http://localhost:8081 DEMO_PASSWORD=... ./scripts/reset-demo.sh

Local database reset (deletes the local demo database):
  CONFIRM=yes ./scripts/reset-demo.sh

Then restart the backend so Flyway re-applies the schema and seed data.
EOF
  exit 1
fi

docker compose down -v
docker compose up -d --wait postgres

echo
echo "PostgreSQL is clean and running."
echo "Restart the backend now, for example:"
echo "  cd backend && mvn spring-boot:run"
