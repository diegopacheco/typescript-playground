#!/usr/bin/env bash
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

require bun
out="$( cd "$ROOT/frontend" && bunx playwright test --reporter=line 2>&1 )" || { printf "%s\n" "$out" >&2; fail "e2e tests failed"; }
printf "%s\n" "$out" | tail -5
count="$(printf "%s\n" "$out" | sed -n 's/^ *\([0-9][0-9]*\) passed.*/\1/p' | tail -1)"
[ -n "$count" ] && [ "$count" -gt 0 ] || fail "e2e ran 0 tests"
log "e2e tests passed: $count"
