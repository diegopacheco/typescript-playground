#!/usr/bin/env bash
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

require bun
( cd "$ROOT/backend" && bun run typecheck ) || fail "backend build failed"
log "backend built"
