# Registro de decisiones

## 2026-12-17 · Historial persistente como fuente autoritativa

Undo y redo deben representar versiones completas de `albums-config.json` y
sobrevivir al reinicio. Elegimos un `albums-history.json` versionable con el
estado actual, pasado y futuro, limitado a diez estados recuperables en total.
El historial se escribe antes que la configuración y puede repararla tras una
interrupción. Esto duplica parte de los datos y hace que una edición manual
aislada de `albums-config.json` sea reemplazada; a cambio mantiene coherentes
el cursor del historial y el archivo usado por la aplicación. Solo el guardado
de un álbum crea una versión. Crear álbumes sincroniza el estado sin crearla.

Se descartó mantener el historial solo en Angular porque se perdería al cerrar
el navegador y no representaría de forma fiable el archivo persistido.

## 2026-12-17 · Verificar el frontend en una copia temporal

Angular empaqueta src/assets y hay enlaces a bibliotecas personales. Ejecutar
el build habitual en el árbol de trabajo mezcla esos recursos con la verificación.
Cambiar angular.json también afectaría al editor. Elegimos copiar solo fuentes
y configuración necesarias, excluir álbumes y enlaces, y reutilizar node_modules.
Esto mantiene el comportamiento del editor a costa de una compilación en frío.
Al añadir entradas de compilación hay que revisar scripts/verify.mjs.

## 2026-12-17 · Mostrar todos los resultados

Detenerse al primer fallo de lint habría ocultado el estado de las pruebas.
El verificador ejecuta los cuatro controles y devuelve un código distinto de
cero si falla alguno. Tarda más ante fallos tempranos y facilita el diagnóstico.
El servidor queda pendiente de pruebas con almacenamiento aislado.
