#!/usr/bin/env bash
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

require bun
log "setup started"
( cd "$ROOT/backend" && bun install )
( cd "$ROOT/frontend" && bun install && bunx playwright install chromium )
if [ -f "$ROOT/.gitignore" ] && ! grep -q '^\.run/$' "$ROOT/.gitignore"; then
  printf ".run/\n" >>"$ROOT/.gitignore"
fi
log "setup done"
