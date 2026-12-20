#!/usr/bin/env bash
# Crea (la primera vez) o actualiza (las siguientes) el backend de la carta.
# Ejecútalo en AWS CloudShell, dentro de la carpeta del repositorio:
#   bash backend/desplegar.sh tucorreo@gmail.com
# Puedes volver a ejecutarlo cuando cambies backend/contenido.mjs o backend/index.mjs.
set -euo pipefail

NOMBRE="carta-navidad"
EMAIL="${1:-}"
DIR="$(cd "$(dirname "$0")" && pwd)"
REGION="${AWS_REGION:-$(aws configure get region)}"
CUENTA="$(aws sts get-caller-identity --query Account --output text)"
export AWS_PAGER=""

echo "== Cuenta $CUENTA, región $REGION"

# ---------- 1. Tabla del contador (DynamoDB)
if aws dynamodb describe-table --table-name "$NOMBRE" >/dev/null 2>&1; then
  echo "== Tabla ya existe"
else
  echo "== Creando tabla..."
  aws dynamodb create-table --table-name "$NOMBRE" \
    --attribute-definitions AttributeName=pk,AttributeType=S \
    --key-schema AttributeName=pk,KeyType=HASH \
    --provisioned-throughput ReadCapacityUnits=2,WriteCapacityUnits=2 >/dev/null
  aws dynamodb wait table-exists --table-name "$NOMBRE"
fi
TABLA_ARN="arn:aws:dynamodb:$REGION:$CUENTA:table/$NOMBRE"

# ---------- 2. Avisos por correo (SNS)
TOPIC_ARN="$(aws sns create-topic --name "$NOMBRE" --query TopicArn --output text)"
if [ -n "$EMAIL" ]; then
  aws sns subscribe --topic-arn "$TOPIC_ARN" --protocol email --notification-endpoint "$EMAIL" >/dev/null
  echo "== Suscripción enviada a $EMAIL (revisa tu correo y CONFIRMA)"
fi

# ---------- 3. Permisos de la función (IAM)
ROL="$NOMBRE-rol"
if ! aws iam get-role --role-name "$ROL" >/dev/null 2>&1; then
  echo "== Creando rol..."
  aws iam create-role --role-name "$ROL" --assume-role-policy-document '{
    "Version":"2012-10-17",
    "Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]
  }' >/dev/null
  aws iam attach-role-policy --role-name "$ROL" \
    --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
  NUEVO_ROL=1
fi
aws iam put-role-policy --role-name "$ROL" --policy-name acceso-carta --policy-document "{
  \"Version\":\"2012-10-17\",
  \"Statement\":[
    {\"Effect\":\"Allow\",\"Action\":[\"dynamodb:GetItem\",\"dynamodb:UpdateItem\",\"dynamodb:DeleteItem\"],\"Resource\":\"$TABLA_ARN\"},
    {\"Effect\":\"Allow\",\"Action\":\"sns:Publish\",\"Resource\":\"$TOPIC_ARN\"}
  ]}"
ROL_ARN="$(aws iam get-role --role-name "$ROL" --query Role.Arn --output text)"
[ "${NUEVO_ROL:-0}" = 1 ] && { echo "== Esperando que el rol esté listo..."; sleep 15; }

# ---------- 4. Empaquetar el código
ZIP="$(mktemp -d)/funcion.zip"
(cd "$DIR" && python3 -m zipfile -c "$ZIP" index.mjs contenido.mjs)

# ---------- 5. Crear o actualizar la función (Lambda)
if aws lambda get-function --function-name "$NOMBRE" >/dev/null 2>&1; then
  echo "== Actualizando código de la función..."
  aws lambda update-function-code --function-name "$NOMBRE" --zip-file "fileb://$ZIP" >/dev/null
  aws lambda wait function-updated --function-name "$NOMBRE"
else
  echo "== Creando función..."
  CLAVE="$(python3 -c 'import secrets; print(secrets.token_urlsafe(9))')"
  for intento in 1 2 3 4 5; do
    if aws lambda create-function --function-name "$NOMBRE" \
        --runtime nodejs22.x --handler index.handler --role "$ROL_ARN" \
        --timeout 10 --memory-size 256 --zip-file "fileb://$ZIP" \
        --environment "Variables={TABLA=$NOMBRE,TOPIC_ARN=$TOPIC_ARN,FECHA_APERTURA=2026-12-25T00:00:00-05:00,MODO_PRUEBA=true,NOTIFICAR=false,CLAVE_ADMIN=$CLAVE}" \
        >/dev/null; then break; fi
    echo "   (el rol aún no está listo, reintento en 10 s)"; sleep 10
  done
  aws lambda wait function-active-v2 --function-name "$NOMBRE"
  echo "== Clave admin generada: $CLAVE   <-- GUÁRDALA"
fi

# ---------- 6. URL pública de la función
if ! aws lambda get-function-url-config --function-name "$NOMBRE" >/dev/null 2>&1; then
  echo "== Creando URL pública..."
  aws lambda create-function-url-config --function-name "$NOMBRE" --auth-type NONE \
    --cors 'AllowOrigins=*,AllowMethods=GET' >/dev/null
  aws lambda add-permission --function-name "$NOMBRE" --statement-id url-publica \
    --action lambda:InvokeFunctionUrl --principal '*' --function-url-auth-type NONE >/dev/null
  aws lambda add-permission --function-name "$NOMBRE" --statement-id url-publica-invoke \
    --action lambda:InvokeFunction --principal '*' --invoked-via-function-url >/dev/null 2>&1 || \
  aws lambda add-permission --function-name "$NOMBRE" --statement-id url-publica-invoke \
    --action lambda:InvokeFunction --principal '*' >/dev/null 2>&1 || true
fi
URL="$(aws lambda get-function-url-config --function-name "$NOMBRE" --query FunctionUrl --output text)"

echo
echo "=============================================================="
echo " LISTO. URL del backend (pégala en web/config.js):"
echo "   $URL"
echo
echo " Prueba rápida:"
curl -s "$URL" || true
echo
echo "=============================================================="
