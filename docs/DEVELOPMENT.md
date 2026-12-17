# Desarrollo local

Entorno de verificación observado en macOS con Node 22.14, npm 10.9 y Chrome.
Desde la raíz instala el frontend con `npm ci` y el servidor con
`npm --prefix config-server ci`. Para trabajar solo en lógica y pruebas basta
con `npm run verify`.

## Editor completo

Usa una copia de desarrollo con configuración ficticia, sin enlaces personales
y con una carpeta de imágenes desechables. Revisa los archivos rastreados
antes de arrancar. El servidor permite CORS abierto y APP_HOST solo aparece
en el mensaje de inicio. Evita redes no confiables y no lo expongas a internet.

En una terminal desde la raíz ejecuta los comandos del servidor.

```sh
npm --prefix config-server ci
APP_PORT=3333 APP_HOST=localhost APP_PROTOCOL=http:// npm --prefix config-server start
```

En otra ejecuta `npm start` y abre http://localhost:4200. Para detener cada
proceso usa Ctrl+C. El selector de carpetas requiere osascript en macOS.

El arranque del servidor no está verificado. Falta declarar cors en su manifiesto
aunque app.ts lo importa. Resolverlo desde dependencias del frontend es frágil.

El primer acceso al historial crea `config-server/albums-history.json` desde la
configuración actual. El archivo se puede versionar junto con
`albums-config.json`; ambos contienen configuración, no las imágenes enlazadas.
