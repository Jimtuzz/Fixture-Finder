#!/usr/bin/env bash
# Builds a throwaway database from the migration + seed and runs the security checks.
# Needs a local Postgres. Usage: PGHOST=/tmp/pg PGPORT=5433 PGUSER=postgres supabase/tests/run.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
DB=fixture_finder_test
dropdb --if-exists "$DB" && createdb "$DB"
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f supabase/tests/fake_supabase.sql -f supabase/migrations/0001_init.sql -f supabase/seed.sql
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f supabase/tests/rls_test.sql 2>&1 | grep -E "NOTICE|ERROR|FAIL" | sed 's/.*NOTICE:  //'
echo "All database checks passed"
