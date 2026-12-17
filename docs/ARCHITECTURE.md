# Arquitectura

En `src/app/app.routes.ts`, la ruta `/` abre HomeComponent y `/album/:id`
abre AlbumComponent. Una ruta desconocida vuelve al inicio.

1. Home solicita vistas previas mediante GET /albums.
2. Al abrir el editor se solicitan en paralelo GET /album/:id y
   GET /album/directory/:id. El primer recurso describe la composición.
   El segundo permite navegar las fotos disponibles.
3. AlbumStore reúne álbum activo, directorio, plantillas y referencias a
   páginas. En src/app/store, album-store.methods.ts gestiona álbumes y
   page-store.methods.ts gestiona composición y exportación.
4. Un efecto reactivo observa cambios y dispara el guardado mediante
   ConfigService y POST /album/save. Editar puede escribir en disco sin
   pulsar un botón. Conviene probar errores y respuestas fuera de orden.
5. El navegador convierte páginas renderizadas a PNG y las empaqueta en ZIP.

## Límite con el disco

ConfigService llama a Express en localhost:3333. config-server/routes.ts
enlaza las rutas con config-controller.ts. GET /pick-folder abre el selector
nativo de macOS. POST /album/create persiste configuración JSON y enlaza la
carpeta elegida bajo src/assets/albums. Una miniatura usa esa ruta para leer
una imagen y reducirla en un canvas. Un enlace apunta al original, por lo
que escribir a través de él podría modificar la biblioteca personal.
