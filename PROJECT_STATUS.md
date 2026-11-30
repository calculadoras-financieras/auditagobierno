# Estado del proyecto

**Última actualización:** 30-11-2026
**Fase actual:** Fase 10 (motor de indicadores) completada y probada — **pendiente de validación del propietario**.

## Terminado y probado
- **Fases 0–4** — Entorno, especificaciones, metodología, arquitectura, base de datos y aplicación en Cloudflare. Web de pruebas: https://auditagobierno-staging.ag-web.workers.dev
- **Fase 9** — Conectores INE, Eurostat y BOE.
- **Fase 10** — Motor de indicadores:
  - 6 fichas metodológicas **aprobadas por el propietario** (`docs/fichas/indicadores.md`).
  - Reglas en base de datos (migración 0008): sin ficha aprobada no hay datos; cambiar una ficha aprobada anula la aprobación; valor vigente por cadena de revisiones.
  - Captura con detección de revisiones, registro de ejecuciones y auditoría.
  - Motor de evaluación determinista (progreso y referencia lineal) sin IA.
  - 101 pruebas automáticas superadas.
  - **Base de pruebas (staging):** 6 indicadores publicados, 422 observaciones oficiales (2018–2026). La web de pruebas muestra "6 indicadores publicados" y la fecha de la última actualización.

## Parcial
- La captura de datos se ejecuta a mano (desde este ordenador). La automatización diaria es la Fase 16.
- La web solo muestra el número de indicadores; las fichas y gráficas públicas llegarán en la Fase 11 (y el diseño en la Fase 5).
- El motor de evaluación está probado, pero aún no hay compromisos a los que aplicarlo (Fase 7).

## No hecho
- Fases 5–8, 11–19.
- Producción: base creada pero en la migración 0007 y sin datos; web de producción sin desplegar.

## Avisos
- El usuario `u-propietario` de staging tiene como correo provisional el "noreply" de GitHub; se cambiará al configurar el acceso al panel (Fase 6).
- La base **local** contiene un "Editor de prueba (solo local)": no existe en staging ni producción.
- Cambios de la Fase 10 aún no subidos a GitHub.
- 5 propuestas de Dependabot abiertas: no fusionar #2 (TypeScript 7) ni #4 (@types/node 26).
