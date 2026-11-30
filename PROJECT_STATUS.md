# Estado del proyecto

**Última actualización:** 30-11-2026
**Fase actual:** Fase 3 (base de datos) completada y probada. Siguiente: Fase 4 (estructura de la aplicación), pendiente de autorización.

## Hecho
- **Fase 0** — Auditoría del entorno (ver `docs/00-auditoria-entorno.md`).
- **Fases 1 y 2** — Especificaciones, metodología v0.1 y arquitectura aprobadas por el propietario (30-11-2026), salvo los puntos abiertos de `TODO.md`.
- **Fase 3** — Base de datos:
  - 7 migraciones SQL en `packages/db/migrations/`: 38 tablas, 7 vistas públicas, 46 disparadores de integridad, 15 índices.
  - Datos base reales: 26 categorías, PP y VOX, ajustes (IA desactivada, tope 0 €). Ningún dato ficticio.
  - 44 pruebas automáticas superadas (`node --test packages/db/test/schema.test.mjs`).
  - Comprobado en D1 simulado con Wrangler (`--local`): las 7 migraciones se aplican y los disparadores funcionan.
- Repositorio Git **solo en local**, sin commits todavía.

## No hecho
- Código de la aplicación web, panel, conectores.
- Base de datos real en Cloudflare (requiere cuenta; Fase 4).
- Ningún dato de legislatura, gobierno, compromiso ni indicador cargado.

## Pendiente del propietario
- Puntos abiertos: compromisos sin plazo (M-005), cargos territoriales (M-006), licencia de datos (M-009), titularidad, repositorio público/privado, nombre.
- Autorizar la Fase 4 (incluye crear cuentas gratuitas de GitHub y Cloudflare, con guía paso a paso).
