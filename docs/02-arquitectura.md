# 02 · Arquitectura técnica

## 1. Vista general

```
                    ┌──────────────────────────── Cloudflare (plan gratuito) ───────────────────────────┐
 Ciudadano ───────▶ │  Worker "web" (Astro SSR + archivos estáticos)                                    │
                    │     ├─ Portal público (/, /compromisos, /indicadores, /comparador, /metodologia)   │
                    │     ├─ API pública de solo lectura (/api/v1/...)                                    │
                    │     └─ Buzón ciudadano (Turnstile antispam)                                         │
 Administrador ───▶ │  Cloudflare Access (login) ─▶ /admin  (panel privado, mismo Worker)                │
                    │                                                                                    │
                    │  Worker "jobs" (Cron Triggers): tareas ligeras (BOE diario, salud de fuentes)       │
                    │                                                                                    │
                    │  D1 (SQLite): base de datos      R2: copias de seguridad y documentos archivados    │
                    └────────────────────────────────────────────▲───────────────────────────────────────┘
                                                                 │ API de D1 (token secreto)
                    ┌──────────────── GitHub (gratis) ───────────┴───────────────────────────────────────┐
                    │  Repositorio (código + migraciones + documentación)                                  │
                    │  GitHub Actions programadas: conectores pesados (INE, Eurostat, BdE…), investigador  │
                    │  de compromisos, comprobación de enlaces, copias de seguridad, pruebas automáticas   │
                    └──────────────────────────────────────────────────────────────────────────────────────┘
                                  │                                │
                         APIs oficiales (INE, Eurostat,      API de IA (opcional, con límite de gasto
                         BOE, BdE, datos.gob.es…)             y solo con autorización)
```

## 2. Decisiones principales (detalle en `DECISIONS.md`)

| Área | Elección | Motivo |
|---|---|---|
| Web | **Astro + TypeScript** con adaptador `@astrojs/cloudflare` | Páginas rápidas (HTML con poco JavaScript), buena compatibilidad con Cloudflare. |
| Alojamiento | **Cloudflare Workers con archivos estáticos** | Es la vía recomendada actualmente por Cloudflare para proyectos nuevos (Pages sigue existiendo). Plan gratuito. |
| Base de datos | **Cloudflare D1** (SQLite) con migraciones SQL versionadas | Gratis hasta 5 GB por cuenta / 500 MB por base de datos; suficiente durante años para texto y series. |
| Archivos | **Cloudflare R2** (10 GB gratis) | Copias de seguridad y copias de documentos oficiales cuando su licencia lo permita. |
| Autenticación admin | **Cloudflare Access** (Zero Trust, gratis hasta 50 usuarios) + tabla de roles propia | No guardamos contraseñas; login con correo y código, o con Google/GitHub. |
| Antispam | **Cloudflare Turnstile** | Gratis, sin cookies de seguimiento. |
| Tareas programadas ligeras | **Cloudflare Cron Triggers** (máx. 5 en plan gratuito, 10 ms CPU) | Funcionan con el ordenador apagado. |
| Tareas programadas pesadas | **GitHub Actions** con calendario | El plan gratuito de Workers limita el tiempo de CPU a 10 ms por ejecución, insuficiente para procesar ficheros grandes. Actions da minutos de ejecución gratis. |
| Validación de datos | **Zod** | Valida toda entrada externa (APIs y formularios). |
| Pruebas | **Vitest** (unitarias e integración), **Playwright** (extremo a extremo, más adelante) | Estándar en TypeScript. |
| Gráficas | Librería ligera en el navegador (a decidir en Fase 11 entre Observable Plot y Chart.js) | Evitar dependencias pesadas. |
| IA | **Opcional y desacoplada**: proveedor de inferencia detrás de una interfaz; por defecto apagada | La web funciona sin IA. |

### Alternativa si el plan gratuito se queda corto
**Workers Paid (≈5 USD/mes)** elimina el límite de 10 ms de CPU y amplía cuotas. Solo se propondrá con datos de consumo y requiere autorización.

## 3. Estructura del repositorio (monorepo con npm workspaces)

```
AuditaGobierno/
├── CLAUDE.md, PROJECT_STATUS.md, ROADMAP.md, DECISIONS.md, TODO.md, CHANGELOG.md, SOURCES.md
├── docs/                      Documentación (requisitos, arquitectura, metodología, despliegue…)
├── apps/
│   └── web/                   Astro: portal público + panel /admin + API pública
├── packages/
│   ├── core/                  Tipos de dominio, reglas, MOTOR DE EVALUACIÓN (TypeScript puro, sin red)
│   ├── db/                    Migraciones SQL de D1, consultas, repositorios
│   ├── connectors/            Un módulo por organismo: ine/, eurostat/, boe/, bde/, segsocial/…
│   ├── research/              Investigador de compromisos: descubrimiento, extracción, duplicados
│   └── ai/                    Interfaz de proveedor de IA, límites de gasto, registro de costes
├── workers/
│   └── jobs/                  Worker de Cron Triggers (tareas ligeras)
├── scripts/                   Scripts ejecutados por GitHub Actions (ETL pesado, copias, enlaces)
├── tests/                     Pruebas de integración y extremo a extremo; datos de prueba (solo en tests)
├── config/                    Configuración no secreta (legislaturas, partidos, calendarios)
└── .github/workflows/         Automatizaciones programadas y pruebas en cada cambio
```

Separación exigida: frontend (`apps/web`), backend/API (`apps/web/src/pages/api` + `packages/db`), conectores (`packages/connectors`), evaluación (`packages/core/evaluation`), automatización (`workers/jobs`, `scripts`, `.github/workflows`).

## 4. Interfaz común de conectores

Cada conector implementa:

```ts
interface Connector {
  id: string;                          // "ine", "eurostat", "boe"…
  listSeries(): SeriesDescriptor[];    // series que conoce y cómo pedirlas
  fetchObservations(series, since?): Promise<RawPayload>;   // llamada a la API oficial
  parse(raw): NormalizedObservation[]; // conversión al formato común (sin perder el original)
  releaseCalendar?(): ReleaseDate[];   // cuándo publica el organismo (para no consultar de más)
}
```

Reglas: guardar siempre el **payload original** (hash + copia en R2 si procede), reintentos con espera creciente (máx. 3), identificador de agente honesto (`AuditaGobiernoBot/0.x (+url de contacto)`), respetar robots.txt y límites.

## 5. Entornos

| Entorno | Dónde | Base de datos |
|---|---|---|
| Local | Ordenador del propietario (`wrangler dev`) | D1 local (archivo SQLite simulado), datos de prueba |
| Preproducción | Cloudflare, subdominio `*.workers.dev` | D1 `auditagobierno-staging` |
| Producción | Cloudflare + dominio propio (cuando se autorice) | D1 `auditagobierno-prod`, **sin datos ficticios** |

## 6. Flujo de publicación (garantía de "nada se publica sin humano")

`detectado → candidato → en_revision → aprobado → publicado` (y `rechazado` / `archivado`).
Solo un usuario con rol *editor* puede pasar a `publicado`. La base de datos impide (con restricciones y disparadores) que un registro creado por el sistema pase a `publicado` sin `approved_by` y `approved_at`.

## 7. Límites del plan gratuito relevantes (verificados en documentación de Cloudflare, nov-2026)

| Recurso | Límite gratuito |
|---|---|
| Peticiones a Workers | 100.000/día |
| CPU por invocación | 10 ms |
| Cron Triggers | 5 por cuenta |
| D1 | 10 bases de datos, 500 MB por base, 5 M filas leídas/día, 100.000 filas escritas/día (desde 1-9-2026 las consultas fallan si se superan) |
| R2 | 10 GB |

Consecuencia de diseño: páginas públicas **cacheadas** (los datos cambian pocas veces al día) para no agotar lecturas de D1.

## 8. Estado real de la implementación (01-12-2026)

Lo implementado difiere del diseño inicial en estos puntos (decisiones en `DECISIONS.md`):

| Diseño inicial | Implementado | Motivo |
|---|---|---|
| Worker `jobs` con Cron Triggers para tareas ligeras | **Todas las tareas programadas en GitHub Actions** (`datos-diarios.yml`, `comprobaciones-mensuales.yml`) | Un solo mecanismo; el plan gratuito de Workers limita a 10 ms de CPU |
| Gráficas con librería (Plot o Chart.js) | SVG propio generado en el servidor | Sin dependencias, funciona sin JavaScript (T-029) |
| Copias de seguridad diarias en R2 | **Time Travel de D1** (restauración a un punto anterior, comprobado); copia externa pendiente de decisión | R2 y su configuración requieren autorización |
| `packages/research`, `packages/ai` | Aún no existen (Fase 13) | — |
| `packages/connectors`, `core`, `db` | Existen, más `packages/indicators` (motor de indicadores) y `packages/commitments` (compromisos, evidencias, metodologías, vigilancia del BOE) | — |

Estructura actual: `apps/web` · `packages/{core,db,connectors,indicators,commitments}` · `data/{compromisos,evidencias,metodologias}` (fichas JSON) · `docs/` · `.github/workflows/`.

### Dependencias (versiones exactas, publicadas hace ≥ 14 días al incorporarlas)
| Paquete | Uso |
|---|---|
| astro 7.4.12 · @astrojs/cloudflare 14.4.8 · @astrojs/check 0.9.12 | Web y comprobación de tipos |
| wrangler 4.162.0 | Cloudflare (D1, despliegue) |
| zod 4.6.7 | Validación de datos externos y fichas |
| typescript 6.0.3 · vitest 5.1.0 · @types/node 24 | Desarrollo y pruebas |
| `node:sqlite` (incluido en Node 24) | Pruebas de base de datos sin dependencias |
Herramientas externas solo para trabajo local: `pdftotext` (verificación de citas). Dependabot revisa las dependencias cada semana con 14 días de espera.
