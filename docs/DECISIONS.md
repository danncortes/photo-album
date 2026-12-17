# Registro de decisiones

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
