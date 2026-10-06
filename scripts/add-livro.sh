#!/usr/bin/env bash
# Adiciona um livro embutido ao painel: avisa se o PDF é escaneado (precisa de OCR),
# comprime quando passa de 8 MB e gera a capa a partir da primeira página.
# Deixa os arquivos em livros/<id>.pdf e capas/<id>.jpg.
#
# Uso: ./scripts/add-livro.sh <id> <caminho-do-pdf>
#
# Depois do script, faltam 3 edições pequenas (ele imprime o lembrete):
#   1. app.py        → LIVROS_PADRAO: adicionar o id
#   2. index.html    → BIBLIOTECA_INICIAL: nova linha do livro
#   3. index.html    → aplicarAtualizacoesGlobais: subir bibliotecaPadrao em +1
#      (é isso que leva o livro às contas que já existem)
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

ID="${1:-}"; SRC="${2:-}"
[[ -n "$ID" && -n "$SRC" ]] || { echo "Uso: $0 <id> <caminho-do-pdf>"; exit 1; }
[[ "$ID" =~ ^[a-z0-9-]{1,40}$ ]] || { echo "Erro: id deve ser só a-z, 0-9 e hífen."; exit 1; }
[[ -f "$SRC" ]] || { echo "Erro: PDF não encontrado: $SRC"; exit 1; }
[[ -e "$ROOT/livros/$ID.pdf" ]] && { echo "Erro: livros/$ID.pdf já existe."; exit 1; }

# PDF escaneado (sem texto extraível) precisa de OCR antes
if ! pdftotext -f 1 -l 3 "$SRC" - 2>/dev/null | grep -q "[[:alpha:]]"; then
  echo "Aviso: as primeiras páginas não têm texto extraível — parece PDF escaneado."
  echo "Rode OCR antes:  ocrmypdf -l por \"$SRC\" saida.pdf   e repasse o resultado."
  exit 1
fi

TAM=$(stat -c%s "$SRC" 2>/dev/null || stat -f%z "$SRC")
if (( TAM > 8000000 )); then
  echo "PDF com $((TAM/1024/1024)) MB — comprimindo (tons de cinza, 72 dpi)…"
  gs -sDEVICE=pdfwrite -dCompatibilityLevel=1.5 -dPDFSETTINGS=/screen \
     -sColorConversionStrategy=Gray -dProcessColorModel=/DeviceGray \
     -dNOPAUSE -dQUIET -dBATCH -sOutputFile="$ROOT/livros/$ID.pdf" "$SRC"
else
  cp "$SRC" "$ROOT/livros/$ID.pdf"
fi

pdftoppm -jpeg -jpegopt quality=82 -r 72 -f 1 -l 1 "$SRC" "$ROOT/capas/$ID-capa"
mv "$ROOT/capas/$ID-capa"-*.jpg "$ROOT/capas/$ID.jpg"

PGS=$(pdfinfo "$SRC" | awk '/^Pages:/{print $2}')
echo "✓ livros/$ID.pdf ($(du -h "$ROOT/livros/$ID.pdf" | cut -f1)) e capas/$ID.jpg prontos — $PGS páginas."
echo
echo "Faltam 3 edições:"
echo "  1. app.py  → LIVROS_PADRAO: adicionar '$ID'"
echo "  2. index.html → BIBLIOTECA_INICIAL, nova linha (ajuste t/a/cat):"
echo "  {id:\"$ID\",t:\"TÍTULO\",a:\"AUTOR\",pgs:$PGS, cat:\"Desenvolvimento\", status:\"fila\", capa:\"/static/capas/$ID.jpg\",pdf:\"builtin:$ID\",pdfNome:\"TÍTULO.pdf\"},"
echo "  3. index.html → aplicarAtualizacoesGlobais: bibliotecaPadrao +1 (nas DUAS ocorrências do número)"
