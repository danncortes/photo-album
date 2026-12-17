# Verificación

Ejecuta `npm run verify` desde la raíz con dependencias instaladas y Chrome
disponible. El resumen final identifica cada etapa. Un código de salida 0
indica que todas pasaron. Las advertencias se muestran sin bloquear.

| Etapa                 | Qué detecta                                                |
| --------------------- | ---------------------------------------------------------- |
| ESLint                | Reglas de código y formato en src                          |
| tsc --noEmit          | Incompatibilidades de tipos en la aplicación               |
| Karma y Jasmine       | Regresiones en ChromeHeadless sin modo interactivo         |
| node:test y vite-node | Historial persistente con archivos temporales              |
| ng build              | Errores de plantillas, empaquetado y límites de producción |

Para aislar una prueba usa `npm test -- --watch=false --browsers=ChromeHeadless --include='src/app/app.component.spec.ts'`.
Usa provideCommonTestDependencies de src/app/testing/test-providers.ts para
interceptar HTTP. El directorio temporal aísla archivos, no bloquea la red.
Las solicitudes de imágenes ficticias pueden producir avisos 404.

La compilación de verify se descarta. No publiques dist desde el árbol local.
El build inicial supera el umbral de aviso de 500 kB y advierte sobre
CommonJS en JSZip y dom-to-image-more. Revisar el peso antes de subir límites.

Las pruebas de config-server cubren el historial con JSON ficticio bajo el
directorio temporal del sistema. Quedan sin cubrir el selector nativo, permisos
de disco y persistencia con el proceso Express real. Para comprobarlos usa una
copia aislada con fotos ficticias, crea un álbum, añade una página, recarga y
compara el orden guardado. Exporta el ZIP y comprueba los PNG.
