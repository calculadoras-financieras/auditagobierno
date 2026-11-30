# Estado del proyecto

**Última actualización:** 30-11-2026
**Fase actual:** Fase 4 completada y probada — **pendiente de validación del propietario** antes de empezar la siguiente.

## Terminado y probado
- **Fase 0** — Auditoría del entorno.
- **Fases 1 y 2** — Especificaciones, metodología v0.2 y arquitectura aprobadas; decisiones resueltas (`DECISIONS.md`).
- **Fase 3** — Base de datos: 7 migraciones (38 tablas, 7 vistas, 46 disparadores), datos base reales.
- **Fase 4** — Estructura de la aplicación:
  - Monorepo `apps/web` + `packages/core` + `packages/db`; Astro 7 sobre Cloudflare Workers.
  - 56 pruebas automáticas, comprobación de tipos y compilación correctas, en local y en GitHub Actions.
  - Repositorio público: https://github.com/calculadoras-financieras/auditagobierno (historial sin correo personal).
  - D1 `auditagobierno-staging` y `auditagobierno-prod` en Cloudflare (Europa occidental), con las migraciones y los 46 disparadores verificados.
  - Web de pruebas: https://auditagobierno-staging.ag-web.workers.dev — responde por HTTPS, `noindex`, lee la D1 de pruebas y muestra estados vacíos.

## Preparado pero no probado todavía
- Nueva configuración de Dependabot (espera de 14 días, agrupación): se aplicará cuando se suba a GitHub.

## No hecho
- Web de producción (Fase 18). La D1 de producción existe pero está vacía y sin web conectada.
- Diseño visual (Fase 5), panel de administración (Fase 6), conectores (Fase 9) y fases posteriores.

## Avisos
- Hay 5 propuestas automáticas de Dependabot abiertas en GitHub. **No fusionar** #2 (TypeScript 7: la CI demostró que rompe `astro check`) ni #4 (@types/node 26). Claude las gestionará.
- El subdominio de workers.dev es `ag-web` (asignado a la cuenta de Cloudflare); se puede cambiar en el panel.
