#!/usr/bin/env bash
# Build para Amplify: solo copia la web estática a dist/
set -euo pipefail
rm -rf dist
mkdir -p dist
cp -r web/* dist/
echo ">> Web copiada a dist/"
if grep -q 'PEGA_AQUI_LA_URL' dist/config.js; then
  echo "AVISO: web/config.js todavía no tiene la URL del backend."
fi
