// Función Lambda de la carta. Se publica con backend/desplegar.sh (desde AWS CloudShell).
// La CONFIGURACIÓN se cambia en: Lambda > carta-navidad > Configuration > Environment variables
//   FECHA_APERTURA  2026-12-25T00:00:00-05:00   (cuándo se abre, hora Lima)
//   MODO_PRUEBA     true | false                 (true = abierta para todos)
//   NOTIFICAR       true | false                 (correos de aviso)
//   CLAVE_ADMIN     tu clave secreta             (para ?preview= y ?admin=)
// Los cambios aplican al instante, sin redesplegar.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand, GetCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { mensajesAntes, sorpresa } from './contenido.mjs';

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const sns = new SNSClient({});
const PK = { pk: 'carta' };

const json = (status, body) => ({
  statusCode: status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(body),
});

const horaLima = () => new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' });

function config() {
  const e = process.env;
  return {
    TABLA: e.TABLA,
    TOPIC_ARN: e.TOPIC_ARN,
    FECHA_APERTURA: e.FECHA_APERTURA || '2026-12-25T00:00:00-05:00',
    MODO_PRUEBA: e.MODO_PRUEBA === 'true',
    NOTIFICAR: e.NOTIFICAR !== 'false',
    CLAVE_ADMIN: e.CLAVE_ADMIN || '',
  };
}

async function avisar(cfg, asunto, mensaje) {
  if (!cfg.NOTIFICAR || !cfg.TOPIC_ARN) return;
  try {
    await sns.send(new PublishCommand({ TopicArn: cfg.TOPIC_ARN, Subject: asunto, Message: mensaje }));
  } catch (e) {
    console.error('No se pudo enviar el aviso', e);
  }
}

function mensajeParaIntentos(n) {
  const elegido = [...mensajesAntes].reverse().find((m) => n >= m.desde) ?? mensajesAntes[0];
  return elegido.texto.replaceAll('{n}', String(n));
}

export const handler = async (event) => {
  const cfg = config();
  const q = event.queryStringParameters ?? {};
  const ahora = Date.now();
  const apertura = Date.parse(cfg.FECHA_APERTURA);

  // ---------- Panel admin: ?admin=CLAVE  /  ?admin=CLAVE&accion=reset
  if (q.admin !== undefined) {
    if (!cfg.CLAVE_ADMIN || q.admin !== cfg.CLAVE_ADMIN) return json(403, { error: 'Clave incorrecta' });
    if (q.accion === 'reset') {
      await db.send(new DeleteCommand({ TableName: cfg.TABLA, Key: PK }));
      return json(200, { estado: 'admin', ok: true, mensaje: 'Contador reiniciado a 0' });
    }
    const { Item } = await db.send(new GetCommand({ TableName: cfg.TABLA, Key: PK }));
    return json(200, {
      estado: 'admin',
      config: { FECHA_APERTURA: cfg.FECHA_APERTURA, MODO_PRUEBA: cfg.MODO_PRUEBA, NOTIFICAR: cfg.NOTIFICAR },
      datos: Item ?? { intentosAntes: 0, visitasDespues: 0 },
    });
  }

  const esPreview = cfg.CLAVE_ADMIN !== '' && q.preview === cfg.CLAVE_ADMIN;
  const abierto = cfg.MODO_PRUEBA || esPreview || ahora >= apertura;

  // ---------- Todavía no es Navidad
  if (!abierto) {
    const { Attributes } = await db.send(new UpdateCommand({
      TableName: cfg.TABLA,
      Key: PK,
      UpdateExpression: 'ADD intentosAntes :uno SET ultimoIntento = :hora',
      ExpressionAttributeValues: { ':uno': 1, ':hora': horaLima() },
      ReturnValues: 'ALL_NEW',
    }));
    const intentos = Number(Attributes?.intentosAntes ?? 1);
    await avisar(cfg, `👀 Intento #${intentos} de abrir la carta`,
      `Alguien intentó abrir la sorpresa antes de tiempo.\nIntento número: ${intentos}\nHora (Lima): ${horaLima()}`);
    return json(200, { estado: 'bloqueado', intentos, faltanMs: apertura - ahora, mensaje: mensajeParaIntentos(intentos) });
  }

  // ---------- Ya es Navidad (o modo prueba / preview)
  let intentosAntes = 0;
  if (esPreview || cfg.MODO_PRUEBA) {
    const { Item } = await db.send(new GetCommand({ TableName: cfg.TABLA, Key: PK }));
    intentosAntes = Number(Item?.intentosAntes ?? 0);
  } else {
    const { Attributes } = await db.send(new UpdateCommand({
      TableName: cfg.TABLA,
      Key: PK,
      UpdateExpression: 'ADD visitasDespues :uno SET primeraApertura = if_not_exists(primeraApertura, :hora), ultimaVisita = :hora',
      ExpressionAttributeValues: { ':uno': 1, ':hora': horaLima() },
      ReturnValues: 'ALL_NEW',
    }));
    intentosAntes = Number(Attributes?.intentosAntes ?? 0);
    if (Number(Attributes?.visitasDespues) === 1) {
      await avisar(cfg, '🎁 ¡Abrió la sorpresa!',
        `La carta se abrió por primera vez.\nHora (Lima): ${horaLima()}\nIntentos antes de tiempo: ${Attributes?.intentosAntes ?? 0}`);
    }
  }

  return json(200, {
    estado: 'abierto',
    modo: esPreview ? 'preview' : cfg.MODO_PRUEBA ? 'prueba' : 'real',
    intentosAntes,
    contenido: sorpresa,
  });
};
