# CLAUDE.md — Instrucciones permanentes de AuditaGobierno

Plataforma independiente de auditoría de compromisos políticos en España. Lema: "Promesas. Datos. Resultados."

## Al empezar cada sesión
1. Leer `PROJECT_STATUS.md`, `TODO.md` y `ROADMAP.md`.
2. Consultar `DECISIONS.md` antes de cambiar arquitectura o metodología.
3. Al terminar: actualizar `PROJECT_STATUS.md`, `TODO.md`, `CHANGELOG.md` (y `DECISIONS.md` si se decidió algo).

## El propietario
- No programa. Comunicación en **español**, sin tecnicismos innecesarios, instrucciones para **Windows** paso a paso (dónde entrar, qué pulsar, qué escribir, qué debe aparecer, qué hacer si falla).
- Una fase pequeña cada vez. No avanzar sin comprobar que la anterior funciona.
- Pedir autorización para: metodología, publicación, gastos, seguridad, aspectos legales, despliegues, borrados.

## Reglas inquebrantables
1. No inventar datos, citas, fechas, minutos, enlaces, cifras ni fuentes. Si algo no se puede verificar, decirlo.
2. Ninguna estadística sin fuente, fecha de referencia y organismo.
3. Nada detectado por automatización o IA se publica sin aprobación humana (`approved_by`, `approved_at`).
4. Históricos inmutables: las revisiones crean registros nuevos (`revision_of`), nunca UPDATE/DELETE.
5. No mezclar metodologías ni series con distinta base sin enlace documentado.
6. No confundir promesa con resultado, ni intención con promesa. Ante la duda: no es compromiso / "No evaluable".
7. No atribuir automáticamente resultados al Gobierno; avisar "correlación ≠ causalidad".
8. PP y Vox con registros independientes; nunca atribuir a uno lo que dijo el otro.
9. Sin datos ficticios en producción. Datos de prueba solo en `tests/` y entorno local.
10. Sin secretos en Git (usar Cloudflare/GitHub Secrets). Sin comandos destructivos sin autorización.
11. No contratar servicios de pago ni comprar dominios sin autorización.
12. No declarar una funcionalidad terminada sin haberla probado.
13. Lenguaje neutral; sin colores ni símbolos de partido como identidad; nunca presentarse como organismo oficial.
14. Respetar robots.txt, condiciones de uso y derechos de autor: enlaces y citas breves, no reproducción íntegra.
15. Cálculos estadísticos con código determinista, nunca con IA.

## Stack (ver `docs/02-arquitectura.md`)
Astro + TypeScript · Cloudflare Workers (estáticos + SSR) · D1 · R2 · Cron Triggers · Cloudflare Access · Turnstile · GitHub Actions para tareas pesadas · Zod · Vitest. Monorepo npm workspaces: `apps/web`, `packages/{core,db,connectors,research,ai}`, `workers/jobs`, `scripts`, `tests`, `config`.

## Documentación
`docs/00-auditoria-entorno.md` · `01-requisitos.md` · `02-arquitectura.md` · `03-modelo-datos.md` · `04-metodologia.md` · `05-automatizaciones.md` · `06-seguridad.md` · `07-despliegue-y-mantenimiento.md` · `08-legal.md` · `09-plan-desarrollo.md` · `SOURCES.md` (raíz).

## Contexto político
Elecciones generales del 29-11-2026 según prensa; resultados oficiales, investidura y composición del Gobierno **no verificados**. Hipótesis de trabajo: Gobierno PP (principal) + Vox (socio). Guardar fechas con estado `hipótesis` hasta su publicación en el BOE.
