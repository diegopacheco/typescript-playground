#!/usr/bin/env bash
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"
require_bun
cd "$ROOT"
bunx tsc --noEmit
"$ROOT/scripts/unit-test.sh"
"$ROOT/scripts/tui-test.sh"
