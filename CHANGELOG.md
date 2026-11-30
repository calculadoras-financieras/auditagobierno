# Registro de cambios

## 30-11-2026 — Fase 11: gráficas e históricos
- Páginas públicas `/indicadores` y `/indicadores/{id}`: último dato, gráfica, periodos, comparación entre organismos, ficha metodológica y tabla de datos.
- Gráfica SVG propia generada en el servidor (sin librerías), accesible, con versión móvil, recuadro de lectura por ratón, dedo o teclado y colores validados para daltonismo.
- Comparaciones EPA↔Eurostat e IPC↔IPCA guardadas en `indicator_relations`.
- Corregidos en pruebas: marcas del eje que dejaban un punto fuera, rótulos finales que se pisaban, recuadro que omitía la serie trimestral, gráfica ilegible en móvil.
- 110 pruebas superadas. Desplegado en la web de pruebas.

## 30-11-2026 — Fase 10 (motor de indicadores)
- Fichas metodológicas de los 6 indicadores (definición en lenguaje claro, metodología, limitaciones, enlaces oficiales comprobados) — `docs/fichas/indicadores.md`.
- Migración 0008: sin ficha aprobada no se capturan datos; cambiar una ficha aprobada anula su aprobación; el valor vigente sigue la cadena de revisiones.
- Paquete `packages/indicators`: sincronización de fichas, captura con detección de revisiones, aprobación con auditoría, alta de usuarios.
- Motor de evaluación determinista (`progressPct`, `linearReference`) sin IA.
- 101 pruebas superadas. Prueba real en D1 local: 422 observaciones, sin duplicados en la segunda captura.
- Fichas aprobadas por el propietario; en la base de pruebas: migración 0008, usuario propietario, 6 indicadores publicados y 422 observaciones oficiales (2018–2026).

## 30-11-2026 — Fase 9: conectores INE, Eurostat y BOE
- Nuevo paquete `packages/connectors`: conectores INE (Tempus3), Eurostat (JSON-stat 2.0) y BOE (sumario diario) con validación de formato, reintentos, huella SHA-256 e identificación honesta.
- Catálogo de 6 series oficiales verificadas en vivo (IPC, EPA, PIB, paro mensual, IPCA, deuda pública).
- Detectadas rupturas de serie: IPC del INE y IPCA de Eurostat cambian de clasificación/base en 2026.
- 22 pruebas nuevas con respuestas reales grabadas (total: 78) y prueba en vivo correcta.
- `erasableSyntaxOnly` activado para que el código TypeScript pueda ejecutarse directamente con Node.

## 30-11-2026 — Fase 4 (remota)
- Conexión de GitHub (`calculadoras-financieras`) y Cloudflare.
- Autor de los commits cambiado al correo privado de GitHub (historial reescrito antes de publicar).
- Repositorio público: https://github.com/calculadoras-financieras/auditagobierno — CI en verde.
- Bases D1 `auditagobierno-staging` y `auditagobierno-prod` (región WEUR) con las 7 migraciones.
- Web de pruebas desplegada: https://auditagobierno-staging.ag-web.workers.dev (noindex).
- Dependabot: espera de 14 días, agrupación de actualizaciones menores, se ignoran TypeScript 7 y @types/node mayores.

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
