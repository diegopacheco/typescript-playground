#!/usr/bin/env bash
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"
require_bun
if [ ! -d "$ROOT/node_modules" ]; then
  "$ROOT/scripts/setup.sh" >&2
fi
exec bun "$ROOT/src/main.ts" "$@"
