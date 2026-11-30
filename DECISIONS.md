# Registro de decisiones

Formato: ID · fecha · estado (Propuesta / Aprobada / Rechazada / Sustituida) · decisión · motivo · alternativas.

## Técnicas

| ID | Fecha | Estado | Decisión | Motivo | Alternativas descartadas |
|---|---|---|---|---|---|
| T-001 | 30-11-2026 | Aprobada | Astro + TypeScript para la web | HTML rápido con poco JS; adaptador oficial para Cloudflare | Next.js (más pesado en Cloudflare), SvelteKit (válido, menos editorial) |
| T-002 | 30-11-2026 | Aprobada | Cloudflare Workers con archivos estáticos (no Pages) | Vía recomendada actualmente por Cloudflare para proyectos nuevos; un único Worker para web, API y panel | Cloudflare Pages |
| T-003 | 30-11-2026 | Aprobada | Cloudflare D1 como base de datos con migraciones SQL | Gratis, integrado, SQLite | Supabase/Postgres (otro proveedor más), Turso |
| T-004 | 30-11-2026 | Aprobada | Tareas pesadas en GitHub Actions; ligeras en Cloudflare Cron | El plan gratuito de Workers limita a 10 ms de CPU por ejecución | Workers Paid desde el inicio (5 USD/mes) |
| T-005 | 30-11-2026 | Aprobada | Cloudflare Access para el panel privado | Sin almacenar contraseñas; gratis hasta 50 usuarios | Autenticación propia con contraseñas |
| T-006 | 30-11-2026 | Aprobada | Monorepo con npm workspaces | npm ya instalado; no añadir pnpm | pnpm, turborepo |
| T-007 | 30-11-2026 | Aprobada | IA desacoplada y apagada por defecto; extracción por reglas primero | Coste 0 y la web funciona sin IA | IA desde el principio |
| T-008 | 30-11-2026 | Aprobada | Observaciones estadísticas inmutables con `revision_of` | Trazabilidad de revisiones de los organismos | Sobrescribir valores |
| T-009 | 30-11-2026 | Aprobada | No eludir bloqueos de acceso (Congreso, Interior, Vox portada) | Respeto de condiciones de uso | Simular navegador |
| T-010 | 30-11-2026 | Aprobada | `origin` genérico + partidos en `commitment_parties` | Sirve para cualquier partido sin cambiar la estructura | Códigos fijos A (PP) / B (Vox) |
| T-011 | 30-11-2026 | Aprobada | Las reglas críticas se hacen cumplir en la base de datos (disparadores), no solo en la aplicación | Un fallo de la aplicación no puede publicar sin aprobación ni alterar históricos | Solo validación en código |
| T-012 | 30-11-2026 | Aprobada | Pruebas de base de datos con `node:test` + `node:sqlite` (sin dependencias) | Funciona ya; en la Fase 4 se integrarán en Vitest | Esperar a la Fase 4 |

## Metodológicas (requieren aprobación del propietario)

Aprobación general del propietario: 30-11-2026. Siguen pendientes M-005, M-006, M-009 y las decisiones de titularidad, repositorio y nombre (ver `TODO.md`).


| ID | Fecha | Estado | Decisión |
|---|---|---|---|
| M-001 | 30-11-2026 | Aprobada | Definición de compromiso: atribuible + futuro comprometido + verificable (`docs/04-metodologia.md` §1) |
| M-002 | 30-11-2026 | Aprobada | 8 tipos de declaración; solo promesa explícita, condicionada y objetivo verificable generan compromiso |
| M-003 | 30-11-2026 | Aprobada | 8 estados de cumplimiento; estado inicial "Sin avances acreditados" o "No evaluable" |
| M-004 | 30-11-2026 | Aprobada | Porcentaje solo con fórmula válida y datos completos; nunca 0 % por falta de datos |
| M-005 | 30-11-2026 | Propuesta | Compromisos sin plazo se evalúan al final de la legislatura |
| M-006 | 30-11-2026 | Propuesta | Cargos territoriales incluidos, marcados, sin generar compromisos nacionales por sí solos |
| M-007 | 30-11-2026 | Aprobada | Fuente secundaria (prensa) no se publica sin aprobación expresa y etiqueta visible |
| M-008 | 30-11-2026 | Aprobada | Sin "probabilidad de cumplimiento" en el MVP; solo trayectoria lineal etiquetada |
| M-009 | 30-11-2026 | Propuesta | Licencia de los datos propios: CC BY 4.0 |
