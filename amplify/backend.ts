import { defineBackend } from '@aws-amplify/backend';
import { Stack, RemovalPolicy } from 'aws-cdk-lib';
import { Table, AttributeType, BillingMode } from 'aws-cdk-lib/aws-dynamodb';
import { Topic } from 'aws-cdk-lib/aws-sns';
import { EmailSubscription } from 'aws-cdk-lib/aws-sns-subscriptions';
import { HttpApi, HttpMethod, CorsHttpMethod } from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import { carta } from './functions/carta/resource';

const backend = defineBackend({ carta });

const fn = backend.carta.resources.lambda;
// Todo se crea en el mismo stack de la función para evitar dependencias circulares
const stack = Stack.of(fn);

// --- Contador de intentos (DynamoDB, capa siempre gratuita con capacidad provisionada baja)
const tabla = new Table(stack, 'TablaContador', {
  partitionKey: { name: 'pk', type: AttributeType.STRING },
  billingMode: BillingMode.PROVISIONED,
  readCapacity: 2,
  writeCapacity: 2,
  removalPolicy: RemovalPolicy.DESTROY,
});
tabla.grantReadWriteData(fn);
backend.carta.addEnvironment('TABLA', tabla.tableName);

// --- Avisos por correo (SNS)
const avisos = new Topic(stack, 'AvisosCarta', { displayName: 'Carta de Navidad' });
avisos.grantPublish(fn);
backend.carta.addEnvironment('TOPIC_ARN', avisos.topicArn);

const email = process.env.EMAIL_AVISOS;
if (email) {
  avisos.addSubscription(new EmailSubscription(email));
}

// --- API pública que consulta la web
const api = new HttpApi(stack, 'ApiCarta', {
  corsPreflight: {
    allowOrigins: ['*'],
    allowMethods: [CorsHttpMethod.GET],
    allowHeaders: ['*'],
  },
});
api.addRoutes({
  path: '/estado',
  methods: [HttpMethod.GET],
  integration: new HttpLambdaIntegration('IntegracionCarta', fn),
});

// La URL de la API se guarda en amplify_outputs.json para que la web la lea
backend.addOutput({
  custom: {
    apiUrl: `${api.apiEndpoint}/estado`,
  },
});
