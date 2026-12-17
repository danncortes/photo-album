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
   pulsar un botón. Los autosaves se encolan en el navegador y el servidor
   serializa guardado, undo y redo para preservar el orden.
5. El navegador convierte páginas renderizadas a PNG y las empaqueta en ZIP.

La selección de plantillas según cantidad y orientación de fotos vive en
`suggested-pages.utils.ts`. El diálogo para crear páginas y la adición de una
foto a una página llena comparten ese algoritmo. Al llenar una página se busca
el primer template sugerido para `N + 1` fotos; si no hay sugerencias se usa el
primer template disponible con esa capacidad.

## Historial del álbum

`config-server/albums-history.json` conserva el estado actual completo de
`albums-config.json`, los estados anteriores y los estados disponibles para
redo. `albums-history.ts` limita a diez la suma de estados recuperables. Solo
POST /album/save crea una versión; crear un álbum sincroniza el estado actual
sin añadir un paso.

El historial es la fuente autoritativa. Cada cambio escribe primero el
historial y después `albums-config.json`, ambos mediante reemplazo atómico. Si
la segunda escritura queda interrumpida, la siguiente lectura repara la
configuración desde el historial. Undo y redo devuelven el álbum activo al
AlbumStore sin activar un nuevo autosave.

## Límite con el disco

ConfigService llama a Express en localhost:3333. config-server/routes.ts
enlaza las rutas con config-controller.ts. GET /pick-folder abre el selector
nativo de macOS. POST /album/create persiste configuración JSON y enlaza la
carpeta elegida bajo src/assets/albums. Una miniatura usa esa ruta para leer
una imagen y reducirla en un canvas. Un enlace apunta al original, por lo
que escribir a través de él podría modificar la biblioteca personal.
