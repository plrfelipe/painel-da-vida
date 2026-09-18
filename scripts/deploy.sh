#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ "$(git branch --show-current)" != "main" ]]; then
  echo "Erro: deploy somente a partir da main." >&2
  exit 1
fi
if [[ -n "$(git status --porcelain)" ]]; then
  echo "Erro: working tree não está limpa. Revise e faça commit antes do deploy." >&2
  git status --short
  exit 1
fi

"$ROOT/scripts/test.sh"
git fetch origin
if ! git merge-base --is-ancestor origin/main HEAD; then
  echo "Erro: origin/main contém commits que ainda não estão no seu HEAD. Rode ./scripts/sync.sh e tente novamente." >&2
  exit 1
fi
git push origin main
