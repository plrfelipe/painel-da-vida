#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ -n "$(git status --porcelain)" ]]; then
  echo "Erro: existem alterações locais. Commit/stash antes de sincronizar." >&2
  git status --short
  exit 1
fi
if [[ "$(git branch --show-current)" != "main" ]]; then
  echo "Erro: sync.sh deve rodar na branch main." >&2
  exit 1
fi

git fetch origin
git rebase origin/main
git status --short --branch
