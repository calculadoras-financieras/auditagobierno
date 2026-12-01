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

Cada indicador tiene `periodicidad` y, cuando existe, el **calendario oficial de publicación** (INE publica su calendario anual). La tarea diaria solo llama a la API si `hoy ≥ próxima_publicación_prevista` y el dato no se ha capturado aún. Ejemplos: IPC (mensual), EPA (trimestral), PIB (trimestral), deuda PDE (trimestral), afiliación (mensual), déficit (trimestral/anual).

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
