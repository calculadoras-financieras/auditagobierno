# Estado del proyecto

**Última actualización:** 30-11-2026
**Fase actual:** Fase 9 (conectores INE, Eurostat y BOE) completada y probada — **pendiente de validación del propietario**. Fases 5–8 aún pendientes (orden acordado en `docs/09-plan-desarrollo.md`).

## Terminado y probado
- **Fase 0** — Auditoría del entorno.
- **Fases 1 y 2** — Especificaciones, metodología v0.2 y arquitectura aprobadas.
- **Fase 3** — Base de datos: 7 migraciones (38 tablas, 7 vistas, 46 disparadores).
- **Fase 4** — Aplicación: monorepo, Astro 7 en Cloudflare Workers, CI en GitHub (verde), D1 `staging` y `prod`, web de pruebas https://auditagobierno-staging.ag-web.workers.dev. Validada por el propietario.
- **Fase 9** — Conectores (`packages/connectors`):
  - INE, Eurostat y BOE, con validación de formato, reintentos, huella SHA-256 e identificación honesta.
  - 6 series oficiales verificadas en vivo: IPC, tasa de paro EPA, PIB, paro mensual Eurostat, IPCA y deuda pública.
  - BOE: sumario diario leído completo (28-11-2026: 326 disposiciones); los días sin BOE se reconocen.
  - 78 pruebas automáticas superadas (22 nuevas con respuestas reales grabadas); tipos sin errores; prueba en vivo correcta.

## Parcial
- Los conectores obtienen y normalizan datos, pero **todavía no los guardan en la base de datos** (se hará en la Fase 10, con las fichas de indicador aprobadas).
- Pendiente de subir a GitHub los cambios de la Fase 9 (CI no ejecutada aún sobre ellos).

## No hecho
- Fase 5 (diseño visual), 6 (panel), 7 (compromisos), 8 (evidencias), 10 (motor de indicadores), 11+ (gráficas, comparador, investigador, buzón, automatizaciones, despliegue público).

## Avisos
- Rupturas de serie en 2026: IPC (INE) e IPCA (Eurostat) cambian de clasificación y base. Antes de comparar "antes/después" hay que documentar el enlace (Fase 10).
- 5 propuestas de Dependabot abiertas en GitHub: no fusionar #2 (TypeScript 7) ni #4 (@types/node 26).
