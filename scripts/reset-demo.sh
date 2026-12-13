#!/usr/bin/env bash
set -euo pipefail

if [[ "${CONFIRM:-}" != "yes" ]]; then
  cat <<'EOF'
This resets the LOCAL demo database and deletes all local demo data.

Run it as:
  CONFIRM=yes ./scripts/reset-demo.sh

Then restart the backend so Flyway re-applies the schema and seed data.
EOF
  exit 1
fi

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

docker compose down -v
docker compose up -d --wait postgres

echo
echo "PostgreSQL is clean and running."
echo "Restart the backend now, for example:"
echo "  cd backend && mvn spring-boot:run"
