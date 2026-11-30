# Estado del proyecto

**Última actualización:** 30-11-2026
**Fase actual:** Fases 7–8 (compromisos y evidencias) completadas — **lote 1 aprobado y publicado en la web de pruebas**; pendiente de validación del propietario.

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

## Parcial
- Todos los compromisos están "No evaluable": faltan sus metodologías de evaluación (requieren aprobación).
- En la base local el lote 1 está importado pero sin aprobar (la aprobación se registró en staging).
- El flujo de corrección pública de compromisos ya publicados está garantizado por la base de datos, pero aún no tiene script ni pantalla.
- Sin panel de administración (Fase 6): las aprobaciones se hacen con scripts tras la conformidad del propietario en la conversación.

## Pendiente del propietario
- Validar las Fases 7–8 en la web de pruebas y elegir la siguiente fase.

## Avisos
- Cambios de las Fases 7–8 aún no guardados en Git ni subidos a GitHub.
- Producción sigue sin tocar (migración 0007, sin datos).
- 5 propuestas de Dependabot abiertas: no fusionar #2 (TypeScript 7) ni #4 (@types/node 26).
