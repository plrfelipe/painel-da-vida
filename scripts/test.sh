#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

python3 -m unittest test_app -v
node test_features.cjs
node test_updates.cjs
if [[ -f test_notes.cjs ]]; then
  node test_notes.cjs
fi
git diff --check
