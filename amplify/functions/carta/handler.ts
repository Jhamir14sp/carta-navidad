import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  UpdateCommand,
  GetCommand,
  DeleteCommand,
} from '@aws-sdk/lib-dynamodb';
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { mensajesAntes, sorpresa } from './contenido';

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const sns = new SNSClient({});

const TABLA = process.env.TABLA!;
const TOPIC_ARN = process.env.TOPIC_ARN!;
const FECHA_APERTURA = process.env.FECHA_APERTURA ?? '2026-12-25T00:00:00-05:00';
const MODO_PRUEBA = process.env.MODO_PRUEBA === 'true';
const CLAVE_ADMIN = process.env.CLAVE_ADMIN ?? '';
const NOTIFICAR = process.env.NOTIFICAR !== 'false';
const PK = { pk: 'carta' };

const json = (status: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode: status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(body),
});

const horaLima = () =>
  new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' });

async function avisar(asunto: string, mensaje: string) {
  if (!NOTIFICAR) return;
  try {
    await sns.send(new PublishCommand({ TopicArn: TOPIC_ARN, Subject: asunto, Message: mensaje }));
  } catch (e) {
    console.error('No se pudo enviar el aviso', e);
  }
}

function mensajeParaIntentos(n: number) {
  const elegido = [...mensajesAntes].reverse().find((m) => n >= m.desde) ?? mensajesAntes[0];
  return elegido.texto.replaceAll('{n}', String(n));
}

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  const q = event.queryStringParameters ?? {};
  const ahora = Date.now();
  const apertura = Date.parse(FECHA_APERTURA);

  // ---------- Panel admin: ?admin=CLAVE&accion=ver|reset
  if (q.admin !== undefined) {
    if (!CLAVE_ADMIN || q.admin !== CLAVE_ADMIN) return json(403, { error: 'Clave incorrecta' });

    if (q.accion === 'reset') {
      await db.send(new DeleteCommand({ TableName: TABLA, Key: PK }));
      return json(200, { estado: 'admin', ok: true, mensaje: 'Contador reiniciado a 0' });
    }
    const { Item } = await db.send(new GetCommand({ TableName: TABLA, Key: PK }));
    return json(200, {
      estado: 'admin',
      config: { FECHA_APERTURA, MODO_PRUEBA, NOTIFICAR },
      datos: Item ?? { intentosAntes: 0, visitasDespues: 0 },
    });
  }

  const esPreview = CLAVE_ADMIN !== '' && q.preview === CLAVE_ADMIN;
  const abierto = MODO_PRUEBA || esPreview || ahora >= apertura;

  // ---------- Todavía no es Navidad
  if (!abierto) {
    const { Attributes } = await db.send(
      new UpdateCommand({
        TableName: TABLA,
        Key: PK,
        UpdateExpression: 'ADD intentosAntes :uno SET ultimoIntento = :hora',
        ExpressionAttributeValues: { ':uno': 1, ':hora': horaLima() },
        ReturnValues: 'ALL_NEW',
      }),
    );
    const intentos = Number(Attributes?.intentosAntes ?? 1);

    await avisar(
      `👀 Intento #${intentos} de abrir la carta`,
      `Alguien intentó abrir la sorpresa antes de tiempo.\nIntento número: ${intentos}\nHora (Lima): ${horaLima()}`,
    );

    return json(200, {
      estado: 'bloqueado',
      intentos,
      faltanMs: apertura - ahora,
      mensaje: mensajeParaIntentos(intentos),
    });
  }

  // ---------- Ya es Navidad (o modo prueba / preview)
  if (!esPreview && !MODO_PRUEBA) {
    const { Attributes } = await db.send(
      new UpdateCommand({
        TableName: TABLA,
        Key: PK,
        UpdateExpression:
          'ADD visitasDespues :uno SET primeraApertura = if_not_exists(primeraApertura, :hora), ultimaVisita = :hora',
        ExpressionAttributeValues: { ':uno': 1, ':hora': horaLima() },
        ReturnValues: 'ALL_NEW',
      }),
    );
    if (Number(Attributes?.visitasDespues) === 1) {
      await avisar(
        '🎁 ¡Abrió la sorpresa!',
        `La carta se abrió por primera vez.\nHora (Lima): ${horaLima()}\nIntentos antes de tiempo: ${Attributes?.intentosAntes ?? 0}`,
      );
    }
  }

  return json(200, {
    estado: 'abierto',
    modo: esPreview ? 'preview' : MODO_PRUEBA ? 'prueba' : 'real',
    contenido: sorpresa,
  });
};
