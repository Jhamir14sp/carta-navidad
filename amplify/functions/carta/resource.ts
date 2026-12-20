import { defineFunction } from '@aws-amplify/backend';

/**
 * CONFIGURACIÓN
 * Estos valores se leen de las "Environment variables" que pongas en la consola
 * de Amplify (Hosting > Environment variables). Si no pones nada, se usan los
 * valores por defecto de aquí abajo.
 * Ojo: después de cambiar una variable hay que volver a desplegar
 * (git push o "Redeploy this version").
 */
export const carta = defineFunction({
  name: 'carta',
  entry: './handler.ts',
  timeoutSeconds: 10,
  environment: {
    // Momento en que se abre la sorpresa (medianoche del 25 de diciembre, hora de Lima)
    FECHA_APERTURA: process.env.FECHA_APERTURA ?? '2026-12-25T00:00:00-05:00',
    // "true" = la web se ve abierta para todos (úsalo solo mientras desarrollas)
    MODO_PRUEBA: process.env.MODO_PRUEBA ?? 'false',
    // Clave secreta para ?preview=, ?admin=  (si está vacía, el panel admin queda desactivado)
    CLAVE_ADMIN: process.env.CLAVE_ADMIN ?? '',
    // "true" = enviar correo cuando ella intente entrar antes / cuando abra la sorpresa
    NOTIFICAR: process.env.NOTIFICAR ?? 'true',
  },
});
