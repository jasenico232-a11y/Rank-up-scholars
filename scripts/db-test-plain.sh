#!/usr/bin/env bash
# Runs the migrations and smoke tests on a plain Postgres 16 (no Supabase).
# Uses PGHOST/PGPORT/PGUSER from the environment. Creates and drops a
# scratch database. Fails if any line says BUG. Needs pnpm install first
# (the demo test builds its SQL with the seed script).
set -euo pipefail
# Without this, a failing psql inside $( ) would not stop the run.
shopt -s inherit_errexit
cd "$(dirname "$0")/.."
DB="rankup_test_$$"
psql -v ON_ERROR_STOP=1 -q -c "create database $DB" postgres
trap 'psql -q -c "drop database if exists $DB" postgres >/dev/null' EXIT
psql -q -c "do \$\$ begin create role authenticated; exception when duplicate_object then null; end \$\$; do \$\$ begin create role anon; exception when duplicate_object then null; end \$\$;" "$DB"
OUT=$( {
  psql -v ON_ERROR_STOP=1 -q -f supabase/tests/00_stub_for_plain_postgres.sql "$DB"
  for f in supabase/migrations/*.sql; do psql -v ON_ERROR_STOP=1 -q -f "$f" "$DB"; done
  psql -v ON_ERROR_STOP=1 -q -f supabase/tests/rls_and_scoring_smoke.sql -f supabase/tests/join_and_setup_smoke.sql "$DB"
  # Demo data: add it, play on it, remove it, prove real data is untouched.
  # The SQL comes from the same builders the seed script runs.
  T=$(mktemp -d)
  pnpm -s tsx scripts/seed-demo.ts --print --teacher teacher.one@example.test > "$T/seed.sql"
  pnpm -s tsx scripts/seed-demo.ts --print --remove --yes > "$T/remove.sql"
  psql -v ON_ERROR_STOP=1 -q -f supabase/tests/demo/1_before.sql -f "$T/seed.sql" -f supabase/tests/demo/2_after_seed.sql \
    -f "$T/remove.sql" -f supabase/tests/demo/3_after_remove.sql "$DB"
  rm -rf "$T"
} 2>&1 )
echo "$OUT"
if grep -q "BUG" <<<"$OUT"; then echo "FAILED: a check printed BUG"; exit 1; fi
if grep -q "ERROR:" <<<"$OUT"; then echo "FAILED: SQL error"; exit 1; fi
echo "All database checks passed."
