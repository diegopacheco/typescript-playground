#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

require_bun() {
  if ! command -v bun >/dev/null 2>&1; then
    echo "bun is not installed: https://bun.sh" >&2
    exit 1
  fi
}

run_tests() {
  local label="$1"
  shift
  local out
  set +e
  out="$(cd "$ROOT" && bun test "$@" 2>&1)"
  local code=$?
  set -e
  echo "$out"
  local passed
  passed="$(echo "$out" | sed -n 's/^ *\([0-9][0-9]*\) pass$/\1/p' | tail -1)"
  if [ "$code" -ne 0 ]; then
    echo "$label tests failed" >&2
    exit "$code"
  fi
  if [ -z "$passed" ] || [ "$passed" -eq 0 ]; then
    echo "$label tests: 0 tests ran" >&2
    exit 1
  fi
  echo "$label tests: $passed passed"
}
