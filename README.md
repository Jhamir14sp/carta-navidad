# Carta de Navidad 🎄

## Estructura

```
web/                          ← la página (HTML, CSS, JS)
amplify/backend.ts            ← crea la API, el contador (DynamoDB) y los avisos por correo (SNS)
amplify/functions/carta/
  resource.ts                 ← configuración (fecha, modo prueba, clave admin)
  handler.ts                  ← lógica: bloquea, cuenta intentos, avisa
  contenido.ts                ← ✏️ AQUÍ escribes la carta y los mensajes "antes de tiempo"
amplify.yml                   ← instrucciones de build para Amplify
```

## Variables de entorno (Amplify > tu app > Hosting > Environment variables)

| Variable         | Ejemplo                        | Para qué sirve |
|------------------|--------------------------------|----------------|
| `CLAVE_ADMIN`    | `algo-largo-y-secreto-123`     | Clave para preview y panel admin |
| `EMAIL_AVISOS`   | `tucorreo@gmail.com`           | Correo donde te llegan los avisos |
| `MODO_PRUEBA`    | `true` / `false`               | `true` = web abierta para todos |
| `NOTIFICAR`      | `true` / `false`               | Apaga los correos mientras pruebas |
| `FECHA_APERTURA` | `2026-12-25T00:00:00-05:00`    | Cuándo se abre (hora Lima) |

Después de cambiar una variable hay que redesplegar (Deployments > "Redeploy this version").

## URLs útiles

- `https://TU-URL/` → lo que ve ella (esta URL va en el QR)
- `https://TU-URL/?preview=CLAVE` → ves la carta abierta sin contar como intento
- `https://TU-URL/?admin=CLAVE` → ver contador y configuración
- `https://TU-URL/?admin=CLAVE&accion=reset` → reiniciar contador a 0
