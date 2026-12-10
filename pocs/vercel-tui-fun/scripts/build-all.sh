#!/usr/bin/env bash
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"
require_bun
cd "$ROOT"
bunx tsc --noEmit
mkdir -p dist
bun build --compile src/main.ts --outfile dist/depscope
echo "built $ROOT/dist/depscope"
