# CLAUDE.md — Instrucciones permanentes de Revisando Promesas

Plataforma independiente de auditoría de compromisos políticos en España. Lema: "Promesas. Datos. Resultados."

**Nombre:** hasta el 24-12-2026 se llamó AuditaGobierno (M-038). Conservan ese nombre, a propósito, la carpeta del proyecto, el repositorio de GitHub, los servicios y bases de datos de Cloudflare y los textos ya aprobados (la web los muestra con `withCurrentName`). No cambiarlos sin plan: cambiar `catalog.ts` anula la aprobación de los indicadores.

## Objetivo de la web (propietario, 23-12-2026) — manda sobre cualquier decisión de diseño
La web dice, de forma **meramente informativa, muy sencilla, muy gráfica y muy explícita**, si los partidos que gobiernan cumplen lo que prometieron.
1. **A nadie le gusta leer.** La vista principal de cada página se entiende en cinco segundos: dibujos, colores, cifras grandes y pocas palabras. Lo primero, siempre, cómo va la promesa. **Excepción temporal en la portada (M-041, 24-12-2026):** arriba las promesas con fecha o cifra y lo que más preocupa; el marcador de cumplidas e incumplidas, abajo hasta que el propietario pida subirlo.
2. **No se pierde contenido.** El detalle (citas, metodología, historial, pruebas) sigue estando, un toque más abajo o plegado, para quien quiera profundizar.
3. **Sirve igual a quien defiende y a quien critica.** El mismo dato, con la misma claridad, tanto si se ha cumplido como si no. Sin suavizar ni exagerar.
4. **Todo se comparte.** Cada promesa, partido, tema, dato y noticia tiene su imagen para redes con un botón «Compartir». Toda página o contenido nuevo debe llevarlo. Las imágenes llevan siempre fecha, fuente, total («12 de 329») y aviso de independencia.
5. **Nada anterior a la toma de posesión es atribuible al nuevo Gobierno**: esos datos son el «punto de partida».
6. **Noticias diarias**: avances en promesas (solo si los hay en los últimos 7 días) y hechos relevantes del Gobierno (nombramientos, ceses, aprobaciones). Nunca peleas entre partidos. Las oficiales y sin opiniones se publican solas; las dudosas, una persona.
7. Antes de dar por buena una pantalla, mirarla en móvil y ordenador, en claro y oscuro, y preguntarse: ¿se entiende sin leer?

## Al empezar cada sesión
**Excepción:** las tareas programadas y los agentes `audit-rp-*` no leen los documentos de estado ni los actualizan (`docs/18-agentes.md`).
1. Leer `PROJECT_STATUS.md`, `TODO.md` y `ROADMAP.md`.
2. Consultar `DECISIONS.md` antes de cambiar arquitectura o metodología.
3. Al terminar: actualizar `PROJECT_STATUS.md`, `TODO.md`, `CHANGELOG.md` (y `DECISIONS.md` si se decidió algo).

## Protocolo "fin de la sesión"
Cuando el propietario escriba **"fin de la sesión"** (y solo entonces), antes de terminar:
1. Actualizar `PROJECT_STATUS.md` con el estado real del proyecto.
2. Actualizar `ROADMAP.md`.
3. Registrar las decisiones importantes en `DECISIONS.md`.
4. Registrar las tareas pendientes en `TODO.md`.
5. Comprobar que no quedan errores pendientes sin documentar.
6. Indicar qué funcionalidades están realmente terminadas y cuáles solo parcialmente implementadas.
7. Indicar qué debe hacer el propietario y qué puede hacer Claude en la siguiente sesión.

Reglas: no marcar ninguna tarea como completada sin haberla probado; no avanzar a nuevas fases sin validar las anteriores.

## El propietario
- No programa. Comunicación en **español**, sin tecnicismos innecesarios, instrucciones para **Windows** paso a paso (dónde entrar, qué pulsar, qué escribir, qué debe aparecer, qué hacer si falla).
- Una fase pequeña cada vez. No avanzar sin comprobar que la anterior funciona.
- **No preguntar lo obvio (propietario, 24-12-2026, M-040).** Datos objetivos y declaraciones literales con fuente comprobada: publicarlos directamente y contarlo después (incluye subir a la web de pruebas y a GitHub). Preguntar solo si hay duda real o interpretación.
- Pedir autorización para: metodología, evaluaciones de cumplimiento, abrir o cambiar la web pública (producción), gastos, seguridad, aspectos legales, borrados.

## Reglas inquebrantables
1. No inventar datos, citas, fechas, minutos, enlaces, cifras ni fuentes. Si algo no se puede verificar, decirlo.
2. Ninguna estadística sin fuente, fecha de referencia y organismo.
3. Lo claro (dato objetivo de fuente oficial, sin interpretar) se publica solo y queda firmado como «Publicación automática» o por delegación; lo dudoso o interpretativo que detecte la automatización o la IA espera aprobación humana (`approved_by`, `approved_at`). Nunca registrar como revisado por una persona lo que no ha visto. **La web pública no dice quién ha aprobado nada** (M-045): ni nombres ni «pendiente de revisión»; queda solo en la base de datos.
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

## Comandos (desde la raíz)
`npm run dev` (web local en http://localhost:4321) · `npm test` · `npm run typecheck` · `npm run build` · `npm run db:migrate:local` · `npm run check` (todo) · `npm run smoke -w @ag/connectors` (prueba en vivo de conectores) · `npm run news-daily -w @ag/commitments -- --target local` (buscar noticias) · `npm run parte -w @ag/commitments -- --target staging` (qué hay nuevo que mirar) · `npm run parecidas -w @ag/commitments -- --target staging --texto "…"` (promesas parecidas) · `node apps/web/scripts/og-images.ts` (rehacer las imágenes de vista previa de enlaces).
Versiones exactas y publicadas hace ≥ 2 semanas. TypeScript 6 (no 7) por compatibilidad con `astro check`.

## Documentación
`docs/00-auditoria-entorno.md` · `01-requisitos.md` · `02-arquitectura.md` · `03-modelo-datos.md` · `04-metodologia.md` · `05-automatizaciones.md` · `06-seguridad.md` · `07-despliegue-y-mantenimiento.md` · `08-legal.md` · `09-plan-desarrollo.md` · `10-conectores.md` · `11-motor-indicadores.md` · `12-graficas.md` · `13-compromisos-evidencias.md` · `14-identidad-visual.md` · `15-buscador-candidatos.md` · `16-plan-lanzamiento.md` · `17-marca-y-comunicacion.md` · `18-agentes.md` · `fichas/` · `guias/` (01 cuentas, 02 clave de Cloudflare, 03 Access, 04 copias de seguridad, 05 activar el buzón, 06 informes de llegadas irregulares, 07 avisos por correo, 08 abrir la web al público, 09 comprar el dominio y reservar nombres, 10 agentes) · `SOURCES.md` (raíz).

## Contexto político
Elecciones generales del 29-11-2026 según prensa; resultados oficiales, investidura y composición del Gobierno **no verificados**. Hipótesis de trabajo: Gobierno PP (principal) + Vox (socio). Guardar fechas con estado `hipótesis` hasta su publicación en el BOE.
