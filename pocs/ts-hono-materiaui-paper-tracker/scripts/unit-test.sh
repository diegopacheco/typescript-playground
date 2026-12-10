#!/usr/bin/env bash
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

require bun
total=0
for part in backend frontend; do
  out="$( cd "$ROOT/$part" && bun run test 2>&1 )" || { printf "%s\n" "$out" >&2; fail "$part unit tests failed"; }
  printf "%s\n" "$out" | tail -5
  count="$(printf "%s\n" "$out" | sed -n 's/^Ran \([0-9][0-9]*\) tests.*/\1/p' | tail -1)"
  [ -n "$count" ] && [ "$count" -gt 0 ] || fail "$part ran 0 unit tests"
  log "$part unit tests: $count passed"
  total=$((total + count))
done
log "unit tests passed: $total"
