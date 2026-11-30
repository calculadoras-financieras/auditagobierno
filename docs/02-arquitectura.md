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
