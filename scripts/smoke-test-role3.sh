#!/usr/bin/env bash
# Role 3 smoke test — run against a running server (default localhost:3000).
# Usage: bash scripts/smoke-test-role3.sh [base-url]
# Expects, without Supabase keys configured:
#   GET  /api/notes            -> 500 graceful "Could not load notes."
#   POST /api/notes/verify {}  -> 400 "Note id is required."
#   POST /api/notes (empty)    -> 400 "Title is required."
set -u
BASE="${1:-http://127.0.0.1:3000}"
fail=0
check() {
  local label="$1" want="$2" got="$3"
  if [ "$want" = "$got" ]; then echo "ok - $label ($got)"; else echo "FAIL - $label: want $want, got $got"; fail=1; fi
}
check "GET /api/notes" 500 "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/notes")"
check "POST /api/notes/verify {}" 400 "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/notes/verify" -H 'Content-Type: application/json' -d '{}')"
check "POST /api/notes empty" 400 "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/notes" -F title='')"
exit "$fail"
