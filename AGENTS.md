# Photo Album

Lee README.md y docs/ antes de proponer el plan. Espera aprobación. Explica en
español el motivo y las consecuencias de cambios importantes con ejemplos del editor.

- Mantén componentes standalone centrados en la interfaz. Usa AlbumStore para
  estado compartido, los métodos de página para composición y ConfigService para HTTP.
  Evita duplicar estado derivable. Separa cálculo de efectos que escriben en disco.
- Implementa primero y después prueba. Usa datos ficticios y el cliente HTTP
  de pruebas. Nunca pruebes contra álbumes reales ni sigas enlaces de fotos.
- No edites ni prepares src/assets/albums, config-server/albums-config.json,
  config-server/temp.json, .env, dist ni fotos personales. Git ya rastrea
  algunos de estos recursos. Revisa rutas y diff antes de publicar.
- Actualiza docs/ cuando cambien contratos, stack o decisiones. Para cerrar
  ejecuta npm run verify. Si cambia Express, añade pruebas aisladas del servidor.
  Para UI comprueba también el flujo afectado con datos ficticios.
- Revisa diff y archivos preparados, informa riesgos y resultados. Tras validar,
  commit y push en la rama actual sin crear ramas ni PR.
