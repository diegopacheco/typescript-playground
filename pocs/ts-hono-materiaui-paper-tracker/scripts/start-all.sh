#!/usr/bin/env bash
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

require bun
log "starting"

PORT="$(service_port backend)" start_bg backend "$ROOT/backend" bun run src/index.ts
wait_port_up "$(service_port backend)" 60 || fail "backend did not open port $(service_port backend), see $LOGS/backend.log"
log "backend up on $(service_url backend)"

FRONTEND_PORT="$(service_port frontend)" BACKEND_PORT="$(service_port backend)" start_bg frontend "$ROOT/frontend" bun ./node_modules/vite/bin/vite.js
wait_port_up "$(service_port frontend)" 60 || fail "frontend did not open port $(service_port frontend), see $LOGS/frontend.log"
log "frontend up on $(service_url frontend)"

"$SCRIPTS/status.sh"

log "links"
for name in $(service_names); do
  printf "%-14s %s\n" "$name" "$(service_url "$name")"
done
