# Carta de Navidad 🎄

```
web/                 ← la página (Amplify la publica tal cual)
  config.js          ← ✏️ URL del backend
backend/
  contenido.mjs      ← ✏️ la carta y los mensajes "antes de tiempo"
  index.mjs          ← lógica: bloquea, cuenta intentos, avisa
  desplegar.sh       ← crea/actualiza el backend (ejecutar en AWS CloudShell)
scripts/build.sh     ← build de Amplify (copia web/ a dist/)
```

## Actualizar el backend (después de editar backend/*)
En AWS CloudShell:
```
cd carta-navidad && git pull && bash backend/desplegar.sh
```

## Configuración (al instante, sin redesplegar)
Lambda → función `carta-navidad` → Configuration → Environment variables → Edit

| Variable | Valor |
|---|---|
| `MODO_PRUEBA` | `true` = abierta para todos (empieza en `true`) |
| `NOTIFICAR` | `true` = enviar correos (empieza en `false`) |
| `FECHA_APERTURA` | `2026-12-25T00:00:00-05:00` |
| `CLAVE_ADMIN` | clave generada al crear (puedes cambiarla) |

## URLs útiles
- `/?preview=CLAVE` → ver la carta abierta sin contar intento
- `/?admin=CLAVE` → ver contador
- `/?admin=CLAVE&accion=reset` → reiniciar contador

## Antes de entregar
`MODO_PRUEBA=false`, `NOTIFICAR=true`, reset del contador, prueba el QR desde otro dispositivo y vuelve a resetear.
