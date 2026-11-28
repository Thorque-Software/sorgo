#!/usr/bin/env bash
# Recrea la base de test (<DB_NAME>_test) y corre vitest contra ella. Los
# argumentos se pasan a vitest (por ejemplo --coverage).
set -euo pipefail

cd "$(dirname "$0")/.."

set -a
source .env
set +a

./scripts/reset-test-db.sh
NODE_ENV=dev DB_NAME="${TEST_DB_NAME:-${DB_NAME}_test}" bunx vitest run "$@"
