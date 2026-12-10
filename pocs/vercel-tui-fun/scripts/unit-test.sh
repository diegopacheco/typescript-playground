#!/usr/bin/env bash
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"
require_bun
run_tests unit test/semver.test.ts test/status.test.ts test/project.test.ts test/registry.test.ts test/store.test.ts
