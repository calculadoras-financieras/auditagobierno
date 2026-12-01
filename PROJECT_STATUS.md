# Estado del proyecto

**Última actualización:** 01-12-2026
**Fase actual:** Fase 5 (diseño visual) publicada en la web de pruebas el 01-12-2026; pendiente de la revisión visual del propietario allí.

## Terminado y probado
- **Fases 0–4** — Entorno, especificaciones, metodología, arquitectura, base de datos y aplicación en Cloudflare.
- **Fases 9–11** — Conectores, motor de indicadores (6 fichas aprobadas, 422 datos oficiales), gráficas e históricos.
- **Fases 7–8 (sistema)**:
  - Fichas de compromiso y evidencia en `data/` con validación automática (cita literal, página/minuto, atribución por partido, huella).
  - Importación siempre "en revisión"; aprobación y publicación solo por un editor, con auditoría.
  - Migración 0009 (página obligatoria, evidencia aprobada para publicar, correcciones públicas obligatorias tras publicar) aplicada en local y staging.
  - Herramientas de evidencias: huella SHA-256, comprobación de enlaces, búsqueda de copia archivada.
  - Páginas `/compromisos` (con filtros) y `/compromisos/{CÓDIGO}`; probadas con datos ficticios solo en local (borrados después).
  - 131 pruebas automáticas superadas.

  - **Lote 1 publicado en la web de pruebas**: 20 compromisos (9 PP, 9 VOX, 2 compartidos) de los programas oficiales, 22 citas verificadas palabra por palabra contra el PDF, aprobados por el propietario. https://auditagobierno-staging.ag-web.workers.dev/compromisos

- **Metodologías (sistema)**: formato versionado, importación sin aprobar, aprobación con auditoría, migración 0010, sección «Cómo se evaluará» en la ficha pública; 135 pruebas.

- **Fase 16**: datos diarios (indicadores + BOE) y comprobaciones mensuales (derogaciones, enlaces, informe público) en GitHub Actions sobre la base de pruebas; alertas del BOE solo para revisión humana; secretos guardados.
- **Transparencia**: páginas `/metodologia`, `/fuentes` (catálogo vigilado con última comprobación) y `/correcciones`; aviso de corrección en fichas.

- **Fase 6 (panel)**: `/admin` con resumen, compromisos, metodologías, indicadores, alertas del BOE, estado del sistema, historial, usuarios y configuración; acciones auditadas; seguridad en tres capas. En la web de pruebas está protegido por Cloudflare Access (toda la web de pruebas pide inicio de sesión) y el propietario ya ha entrado.

## Parcial
- **Fase 5 (diseño)**: modo oscuro por defecto con modo claro, letra serif, paneles con dibujos propios, minigráficas oficiales y estados con icono; portada con «Lo que más preocupa» (CIS). Probado en local (escritorio, móvil, oscuro y claro; contraste automático; 178 pruebas). Datos del CIS y relación problema → área aprobados por el propietario; publicado en la web de pruebas (versión 8954ab05). Falta que el propietario lo revise allí.
- En la base local, los 20 compromisos están publicados con el editor de prueba local (copia de lo aprobado en pruebas) para revisar el diseño; no afecta a staging ni producción.
- Las 20 metodologías están aprobadas y visibles en cada ficha de la web de pruebas, pero aún no hay evaluaciones: los compromisos siguen "No evaluable" hasta la toma de posesión.
- Aunque se aprueben, la evaluación empieza con la toma de posesión del Gobierno (aún no publicada en el BOE).
- El flujo de corrección pública de compromisos ya publicados está garantizado por la base de datos, pero aún no tiene script ni pantalla.

## Pendiente del propietario
- Revisar el nuevo diseño en la web de pruebas (portada, compromisos, una ficha, indicadores; modo oscuro y claro; móvil).
- Validar la sección «Cómo se evaluará» en la web de pruebas y elegir el siguiente paso.

## Avisos
- Cambios de las metodologías aún no guardados en Git ni subidos a GitHub.
- Producción sigue sin tocar (migración 0007, sin datos).
- 5 propuestas de Dependabot abiertas: no fusionar #2 (TypeScript 7) ni #4 (@types/node 26).
