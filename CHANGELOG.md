# Registro de cambios

## 30-11-2026 — Fase 4 (parte local)
- Monorepo con npm workspaces: `apps/web`, `packages/core`, `packages/db`.
- `apps/web`: Astro 7 + adaptador Cloudflare 14, D1 enlazada como `DB`, página de inicio provisional con estados vacíos y API `/api/v1/estado`.
- `packages/core`: vocabulario de dominio y textos públicos de los estados; prueba que lo compara con las restricciones SQL.
- Pruebas migradas a Vitest: 56 superadas. Comprobación de tipos sin errores. Compilación correcta.
- Integración continua en GitHub Actions y Dependabot (se activarán al subir el repositorio).
- Guía para crear las cuentas de GitHub y Cloudflare (`docs/guias/01-cuentas-github-cloudflare.md`).

## 30-11-2026 — Fase 3: base de datos
- 7 migraciones SQL para Cloudflare D1 (`packages/db/migrations/`): contexto político, compromisos y evidencias, indicadores y evaluación, investigador y operación, reglas de integridad, vistas públicas y datos base.
- 46 disparadores hacen cumplir en la propia base de datos: aprobación humana obligatoria, atribución por partido, históricos inmutables, evidencias no sustituibles, evaluación solo con metodología aprobada.
- 44 pruebas automáticas superadas; migraciones comprobadas en D1 simulado con Wrangler.
- Metodología y arquitectura aprobadas por el propietario (ver `DECISIONS.md`).

## 30-11-2026 — Fase 0
- Auditoría del entorno de Windows y pruebas reales de acceso a fuentes oficiales.
- Documentación inicial del proyecto: requisitos, arquitectura, modelo de datos, metodología v0.1 (borrador), fuentes, automatizaciones, seguridad, despliegue, legal y plan de desarrollo.
- Archivos de gestión: `CLAUDE.md`, `PROJECT_STATUS.md`, `ROADMAP.md`, `DECISIONS.md`, `TODO.md`, `CHANGELOG.md`, `SOURCES.md`.
- Repositorio Git local inicializado con `.gitignore` que excluye secretos.
