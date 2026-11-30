# Estado del proyecto

**Última actualización:** 30-11-2026
**Fase actual:** Fase 4 (estructura de la aplicación) — **parte local terminada y probada**; parte remota (cuentas, GitHub, Cloudflare) pendiente del propietario.

## Terminado y probado
- **Fase 0** — Auditoría del entorno.
- **Fases 1 y 2** — Especificaciones, metodología v0.2 y arquitectura aprobadas; todas las decisiones abiertas resueltas (`DECISIONS.md`).
- **Fase 3** — Base de datos: 7 migraciones (38 tablas, 7 vistas, 46 disparadores), datos base reales.
- **Fase 4 (local)**:
  - Monorepo `apps/web` + `packages/core` + `packages/db`.
  - Web Astro 7 sobre el motor de Cloudflare (workerd), conectada a una D1 local con las migraciones aplicadas.
  - Página de inicio provisional y API `/api/v1/estado`: leen la base de datos y muestran **estados vacíos** sin cifras inventadas. Comprobado en el navegador (escritorio y móvil).
  - 56 pruebas automáticas superadas (44 de reglas de base de datos + 12 de coherencia entre código y base de datos).
  - Comprobación de tipos: 0 errores. Compilación: correcta. `npm audit`: 0 vulnerabilidades.
  - Simulación local de la integración continua (`npm ci` limpio + pruebas + tipos + compilación + auditoría): correcta.

## Preparado pero no probado todavía
- Integración continua en GitHub Actions y Dependabot: solo se pueden probar cuando el código esté en GitHub.

## No hecho
- Cuentas de GitHub y Cloudflare; sesiones de `gh` y `wrangler`.
- Repositorio en GitHub; bases de datos D1 reales; despliegue de preproducción.
- Diseño visual definitivo (Fase 5), panel de administración (Fase 6), conectores (Fase 9).

## Avisos
- El commit `8a33559` tiene como autor el correo personal configurado en Git. Antes de publicar el repositorio debe sustituirse por el correo privado de GitHub (requiere autorización).
- La web local muestra "Versión de desarrollo, sin datos publicados" y `noindex`: no debe indexarse.
