# 05 · Automatizaciones

> **Estado real (01-12-2026):** implementadas en GitHub Actions sobre la base de datos de **pruebas**. Ver §5. Las secciones 1–4 son el diseño inicial.

Principio: **consultar cada fuente al ritmo al que publica**, no más. Ninguna automatización publica contenido; solo recoge datos, detecta candidatos y registra errores.

## 1. Dónde se ejecuta cada tarea

| Tarea | Motor | Frecuencia | Motivo |
|---|---|---|---|
| BOE: sumario del día, buscar normas relacionadas con compromisos | Cloudflare Cron | Diaria (lunes–sábado, 9:00 hora peninsular) | Ligera; el BOE publica a diario |
| Salud del sistema (D1 responde, últimas ejecuciones OK) | Cloudflare Cron | Diaria | Ligera |
| Indicadores según calendario del organismo (INE, Eurostat, BdE…) | GitHub Actions | Diaria, pero **solo consulta las series cuya fecha de publicación prevista ha llegado** | Procesar JSON grandes excede 10 ms de CPU |
| Fuentes de PP y Vox (sitemap, API WordPress, Moncloa RSS, YouTube metadatos) | GitHub Actions | Semanal (en campaña o investidura: diaria, configurable) | |
| Extracción de candidatos (reglas; IA solo si se autoriza) | GitHub Actions | Semanal, tras la tarea anterior | |
| Comprobación de enlaces de evidencias | GitHub Actions | Mensual | |
| Informe de cobertura y fuentes caídas | GitHub Actions | Mensual | |
| Copia de seguridad de D1 → R2 | GitHub Actions | Diaria (+ conservación 30 días, mensual 12 meses) | |
| Pruebas automáticas | GitHub Actions | En cada cambio de código | |

Cron Triggers usados en plan gratuito: 2 de 5.

## 2. Calendario por organismo

**Control propio de cada indicador** (petición del propietario, 02-12-2026; decisión T-056). Cada entrada del catálogo (`packages/connectors/src/catalog.ts`, campo `refresh`) fija:
- `check`: cada cuánto se consulta la fuente (diaria, semanal, quincenal o mensual), según el calendario real del organismo. La tarea de GitHub se ejecuta cada día, pero solo consulta cada indicador cuando le toca (20 h, 156 h, 332 h o 692 h desde la última consulta correcta).
- `calendar`: cuándo publica el organismo, en lenguaje claro.
- `maxAgeDays`: días que puede tener como máximo el último dato antes de avisar de un **posible retraso** (calibrado con el retraso real de cada serie el 02-12-2026).
- `ownerTask`: tarea del propietario cuando la fuente no permite el acceso automático (listas de espera; llegadas irregulares cuando exista su lector).

El control se copia en la tabla `indicator_refresh` en cada ejecución y el panel lo muestra en **Datos** (vista `v_data_refresh_status`): estado (al día, posible retraso, error, sin datos), último dato, última comprobación y próxima. El panel avisa también si la tarea automática lleva más de 36 horas sin consultar nada.

**Tareas periódicas del propietario** (panel › **Tareas**; `apps/web/src/lib/owner-tasks.ts`): todo lo que necesita su participación regular, con instrucciones, cuándo toca y un botón «Hecho» que queda registrado (`owner_task_log`, solo inserción). Algunas tareas solo aparecen mientras hay algo pendiente (fichas por revisar, alertas del BOE, frases dudosas, estadísticas con aviso) y la de la toma de posesión se cierra sola cuando se anota el hito.

## 3. Fiabilidad

- **Reintentos**: 3 intentos con espera creciente (1 min, 5 min, 30 min).
- **Registro**: cada ejecución crea una fila en `fetch_runs` (inicio, fin, resultado, nº de registros, error).
- **Validación**: todo dato externo se valida con un esquema; si el formato cambia, la tarea falla de forma controlada y **no escribe datos dudosos**.
- **Alertas**: errores repetidos (≥2 ejecuciones seguidas) generan aviso en el panel y correo al administrador (GitHub envía correo al fallar una Action; sin coste).
- **Idempotencia**: repetir una tarea no duplica observaciones (clave única por indicador + periodo + hash del valor).
- **Inactividad de GitHub**: en repositorios públicos, GitHub desactiva las tareas programadas tras 60 días sin actividad en el repositorio. Mitigación: commit automático mensual del informe de cobertura y aviso en el panel.

## 4. Límites de consumo de IA (cuando se autorice)

- Tope mensual configurable (propuesta inicial: 10 €/mes) aplicado en el código **y** en la consola del proveedor.
- Registro de cada llamada en `ai_runs` con tokens y coste.
- Si se alcanza el tope, la extracción con IA se pausa y el resto del sistema sigue funcionando con reglas.

## 5. Implementación (01-12-2026)

| Flujo | Cuándo | Qué hace |
|---|---|---|
| `Datos diarios` (`.github/workflows/datos-diarios.yml`) | Cada día 10:20 UTC y a mano | Indicadores aprobados respetando la frecuencia (mensuales ≥ 20 h, trimestrales ≥ 70 h entre consultas); sumarios del BOE de los últimos 3 días → alertas de nombramientos del Presidente/ministros y de disposiciones que citan normas vigiladas |
| `Comprobaciones mensuales` (`.github/workflows/comprobaciones-mensuales.yml`) | Día 1 de cada mes 08:00 UTC y a mano | Derogaciones en la API de legislación consolidada del BOE (alerta con «cumplido» sugerido); enlaces de evidencias; informe público `docs/estado-datos.md` guardado en el repositorio (evita la desactivación por inactividad) |
| `Comprobaciones` (`ci.yml`) | Cada cambio | Pruebas, validación de fichas, tipos, compilación, vulnerabilidades |

- Cada ejecución queda en `fetch_runs`; cada fuente anota su última comprobación y errores seguidos en `sources` (visible en `/fuentes`).
- Si un flujo falla, GitHub envía un correo al propietario.
- Secretos: `CLOUDFLARE_API_TOKEN` (permiso único D1:Edit) y `CLOUDFLARE_ACCOUNT_ID`, guardados como secretos del repositorio (guía 02).
- Copias de seguridad: Time Travel de D1 (comprobado); la copia externa periódica queda pendiente de decisión del propietario.

## Noticias de la portada (23-12-2026)
`npm run news-daily -w @ag/commitments -- --target staging`, cada día dentro de «Datos diarios». Lee los canales RSS de La Moncloa y Europa
Press (Nacional) y los nombramientos ya detectados en el BOE; filtra con reglas fijas (`packages/connectors/src/news.ts`) y deja borradores
**pendientes** en `news_items`. El propietario los publica o descarta en el panel › Noticias (también es una tarea del panel). Con
`--file data/noticias/AAAA-MM-DD.json` carga noticias preparadas a mano, también como pendientes.
- Los «avances en promesas» no se detectan solos: se preparan al aprobar una evaluación o una alerta del BOE.
- La base de datos impide publicar un avance anterior a la toma de posesión.
- Condiciones: titular propio, enlace y nombre del medio; nunca el texto. No se usan el Congreso ni EFE (rechazan programas), RTVE (canal sin actualizar) ni el Senado (limita horarios).
