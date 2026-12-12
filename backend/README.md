# Servidor privado opcional para el mecánico

El modo predeterminado conecta directamente con Anthropic y usa la clave del propietario en memoria. Este Worker alternativo mantiene la clave de Anthropic en Cloudflare. El navegador recibe un código temporal distinto y lo envía exclusivamente a `/api/mechanic` por HTTPS en el origen de la aplicación.

## Configuración para el propietario

1. Sirve el garaje desde un dominio propio bajo Cloudflare. En `backend/wrangler.toml`, añade la ruta del Worker antes de `[[ratelimits]]`, sustituyendo ambos dominios por los tuyos. Reserva un `namespace_id` único para el límite.

   ```toml
   routes = [{ pattern = "garaje.ejemplo.com/api/mechanic", zone_name = "ejemplo.com" }]
   ```

2. Desde esta carpeta, con Wrangler autenticado, publica el Worker y define los tres secretos mediante sus solicitudes interactivas. Sin configuración completa rechazará peticiones.

   ```sh
   npx wrangler deploy
   npx wrangler secret put ANTHROPIC_API_KEY
   npx wrangler secret put MECHANIC_TOKEN
   npx wrangler secret put MECHANIC_TOKEN_EXPIRES
   ```

   Usa una clave propia de Anthropic y un código aleatorio separado de 32 a 128 caracteres, por ejemplo el resultado de `openssl rand -hex 32`. Para la caducidad introduce segundos Unix, por ejemplo el resultado de `node -p "Math.floor(Date.now()/1000)+3600"` para una hora. Al renovar, cambia primero el código y después la caducidad. Nunca publiques estos valores ni los añadas al repositorio.

3. En **Mecánico → Activar con clave**, elige **Servidor privado de este sitio**, pega solo el código temporal y elige uno de los dos modelos sugeridos. Al recargar se vuelve al modo directo. La aplicación no cambia de proveedor automáticamente si el servidor falla.

## Alcance

El Worker recibe el contenido seleccionado y lo remite a Anthropic. No guarda consultas. Admite Sonnet 4.6 o Haiku 4.5, hasta 8 MiB por solicitud, cuatro fotos y 1600 tokens de respuesta. El enlace de límite admite seis peticiones autorizadas por minuto por ubicación de Cloudflare. No es un tope global de facturación. Configura límites de gasto en la cuenta de Anthropic.

Este ejemplo está pensado para uso privado. Quien conozca el código podrá consumir cuota hasta su caducidad. Para revocarlo, rótalo o elimina el secreto. La ruta requiere el mismo origen, por lo que un sitio alojado únicamente en github.io puede seguir usando la conexión directa. Las pruebas locales se ejecutan con `node --test tests/backend.test.js` desde la raíz y simulan el proveedor.
