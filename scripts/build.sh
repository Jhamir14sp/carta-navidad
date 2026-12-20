#!/usr/bin/env bash
# Build para Amplify: despliega el backend (API, contador, avisos) y arma la web en dist/
set -euo pipefail

# Muestra solo los NOMBRES de variables de AWS/Amplify disponibles (útil para depurar, sin valores)
echo "Variables disponibles: $(env | cut -d= -f1 | grep -iE '^(AWS|AMPLIFY)' | sort | tr '\n' ' ')"

if [ -z "${AWS_APP_ID:-}" ] || [ -z "${AWS_BRANCH:-}" ]; then
  echo "ERROR: faltan AWS_APP_ID o AWS_BRANCH; no se puede desplegar el backend." >&2
  exit 1
fi

echo ">> Desplegando backend (rama $AWS_BRANCH)..."
npx ampx pipeline-deploy --branch "$AWS_BRANCH" --app-id "$AWS_APP_ID"

echo ">> Generando amplify_outputs.json..."
npx ampx generate outputs --branch "$AWS_BRANCH" --app-id "$AWS_APP_ID"

echo ">> Armando la web en dist/..."
rm -rf dist
mkdir -p dist
cp -r web/* dist/
cp amplify_outputs.json dist/
echo ">> Listo"
echo "porfin"