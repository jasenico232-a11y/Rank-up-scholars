#!/usr/bin/env bash
# Runs the migrations and smoke tests on a plain Postgres 16 (no Supabase).
# Uses PGHOST/PGPORT/PGUSER from the environment. Creates and drops a
# scratch database. Fails if any line says BUG.
set -euo pipefail
cd "$(dirname "$0")/.."
DB="rankup_test_$$"
psql -v ON_ERROR_STOP=1 -q -c "create database $DB" postgres
trap 'psql -q -c "drop database if exists $DB" postgres >/dev/null' EXIT
psql -q -c "do \$\$ begin create role authenticated; exception when duplicate_object then null; end \$\$; do \$\$ begin create role anon; exception when duplicate_object then null; end \$\$;" "$DB"
OUT=$( {
  psql -v ON_ERROR_STOP=1 -q -f supabase/tests/00_stub_for_plain_postgres.sql "$DB"
  for f in supabase/migrations/*.sql; do psql -v ON_ERROR_STOP=1 -q -f "$f" "$DB"; done
  psql -v ON_ERROR_STOP=1 -q -f supabase/tests/rls_and_scoring_smoke.sql -f supabase/tests/join_and_setup_smoke.sql "$DB"
} 2>&1 )
echo "$OUT"
if grep -q "BUG" <<<"$OUT"; then echo "FAILED: a check printed BUG"; exit 1; fi
echo "All database checks passed."
