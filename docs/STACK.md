# Tecnologías

Las versiones declaradas están en los dos package.json y las resoluciones
exactas en sus respectivos package-lock.json. Estos son sus usos observables.
Los motivos originales de selección no están documentados.

| Capa | Herramientas | Función |
| --- | --- | --- |
| Interfaz | Angular 19, TypeScript, CDK | Componentes, rutas, tipos y diálogos |
| Estado | NgRx Signals, RxJS | Estado reactivo y operaciones asíncronas |
| Estilos | Tailwind CSS 4, DaisyUI 5 | Utilidades y temas |
| Exportación | dom-to-image-more, JSZip | Convertir páginas en imágenes y agruparlas |
| Servidor | Node.js, Express 4, vite-node, nodemon | Acceder al disco local y reiniciar en desarrollo |
| Validación | ESLint 9, Prettier, Jasmine, Karma, Chrome | Reglas estáticas, formato y pruebas en navegador |
