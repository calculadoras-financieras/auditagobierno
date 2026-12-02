# 03 · Modelo de datos (diseño lógico)

Base de datos: Cloudflare D1 (SQLite). **Implementado en la Fase 3** (30-11-2026): ver `packages/db/migrations/` y `packages/db/README.md`. Este documento es la descripción en lenguaje claro; si difiere de las migraciones, mandan las migraciones.

**Ajustes respecto al diseño inicial:**
- `commitments.origin` es genérico (`individual`, `compartido`, `acuerdo_coalicion`, `medida_gobierno`) y el partido va en `commitment_parties`. Así sirve para cualquier partido: A = individual + PP, B = individual + VOX, C = compartido, D = acuerdo_coalicion, E = medida_gobierno. F (resultados generales) son indicadores, no compromisos.
- Las aprobaciones de metodologías y evaluaciones van en tablas propias (`methodology_approvals`, `evaluation_approvals`) para que las evaluaciones sean 100 % inmutables.
- El historial de compromisos (`commitment_history`) lo rellena automáticamente la base de datos en cada cambio.

Convenciones: claves `id` de texto (ULID), fechas en ISO 8601 UTC, `created_at`/`updated_at` en todas las tablas, **ningún borrado físico** de datos publicados (se usa `archived_at`).

## 1. Contexto político (configurable, multipartido y multilegislatura)

| Tabla | Campos principales |
|---|---|
| `parties` | id, siglas, nombre, web oficial, color_neutro (no se usan colores corporativos como dominantes) |
| `politicians` | id, nombre, partido_id, cargos (histórico), fuente de identificación |
| `legislatures` | id, número, fecha_elecciones, fecha_constitución_Cortes, fecha_investidura, fecha_toma_posesión, fecha_inicio, fecha_fin_prevista, fecha_fin_real, **estado_verificación** (`hipótesis` / `verificado`), fuente_oficial |
| `governments` | id, legislatura_id, presidente, fecha_inicio, fecha_fin, tipo (monocolor/coalición), fuente (BOE) |
| `government_parties` | gobierno_id, partido_id, rol (principal/socio) |
| `ministries` | id, gobierno_id, nombre, titular, partido_titular, competencias, fecha_inicio/fin, fuente BOE |
| `coalition_agreements` | id, gobierno_id, título, fecha, documento, partidos firmantes |

| `legislature_events` (0020) | hitos de la legislatura con fuente oficial propia: tipo, fecha, previsto/ocurrido, fuente, `revision_of`, aprobación. Solo inserción; la vista `v_public_legislature_events` da la versión vigente |
| `indicator_refresh` (0021) | control de actualización de cada indicador (ritmo de comprobación, calendario, antigüedad máxima, tarea del propietario); se sincroniza desde el catálogo. Vista `v_data_refresh_status` |
| `owner_task_log` (0021) | tareas periódicas del propietario marcadas como hechas (quién, cuándo, nota). Solo inserción |
| `evaluation_rejections` (0022) | propuestas de evaluación rechazadas (quién, cuándo, motivo). Solo inserción. Vistas `v_pending_evaluations` y `v_public_evaluation_evidences` |
| `cm_alerts` (0023) | alertas de las referencias del Consejo de Ministros (iniciativa legislativa o norma vigilada) para revisión humana; se revisan una vez y no se borran |

## 2. Compromisos

**`commitments`**
id · código público (p. ej. `PP-VIV-0001`) · `origin` (A individual PP / B individual Vox / C compartido / D acuerdo de coalición / E medida posterior del Gobierno) · formulación normalizada · categoría_id · subcategoría · `commitment_type` (legislativo, cuantitativo, cualitativo, presupuestario, administrativo, institucional) · objetivo · plazo (fecha o descripción) · ámbito territorial · administración competente · `responsibility` (electoral / ejecutiva / ambas) · estado_evaluación · fecha_última_evaluación · `workflow_status` (candidato, en_revisión, aprobado, publicado, rechazado, archivado) · `created_by` (usuario o `system`) · `approved_by` · `approved_at` · `published_at`.

**`commitment_parties`** (n:m) commitment_id, party_id, rol (autor/coautor/firmante).

**`statements`** (cada declaración concreta; varias declaraciones pueden apoyar un mismo compromiso)
id · commitment_id (nullable hasta agrupar) · politician_id · party_id · texto literal (fragmento breve) · `statement_kind` (promesa explícita, intención, objetivo general, opinión, descriptiva, propuesta de tercero, pregunta de entrevistador, compromiso condicionado) · condición (si es condicionado) · fecha · lugar · contexto · evidence_id · minuto_inicio/fin · confianza_extracción · `extracted_by` (humano / regla / IA + modelo).

**`categories`** las 26 categorías fijas; `subcategories` configurables.

## 3. Evidencias

**`evidences`**
id · tipo (vídeo, entrevista, debate, programa electoral, documento, publicación, diario de sesiones, intervención parlamentaria, norma jurídica, estadística oficial) · url_original · título · autor · organismo_o_medio · fecha_publicación · fecha_consulta · fragmento_relevante (breve) · minuto · transcripción_ref (solo si el derecho lo permite) · `sha256` del contenido descargado · copia_archivada_url (Internet Archive / R2 cuando la licencia lo permita) · `link_status` (ok, redirigido, no_disponible) · última_comprobación.

**`commitment_evidences`** (n:m) con `role`: acredita la promesa / acredita avance / acredita incumplimiento / contexto.

## 4. Evaluación

**`methodologies`** id · commitment_id · versión · tipo · descripción en lenguaje claro · fórmula (estructurada en JSON, interpretada por código determinista) · indicador(es) · criterios para cada estado · `approved_by` · `approved_at` · `superseded_by`.

**`evaluations`** (histórico, nunca se sobrescribe) id · commitment_id · methodology_id · fecha · estado · valor_inicial · objetivo · valor_actual · unidad · fecha_referencia_dato · progreso_pct (nullable: **null si la fórmula no es válida o falta dato**) · trayectoria_lineal_referencia (nullable) · justificación · evidencias usadas · `evaluated_by` · `approved_by`.

## 5. Indicadores y observaciones

**`indicators`** id · nombre · definición · organismo · conector · identificador_estadístico (código serie/tabla) · unidad · periodicidad · cobertura territorial · metodología (texto + URL) · url_origen · `series_links` (cadena de series ante cambios de base, p. ej. IPC base 2021 → base 2025) · tema.

**`observations`** (inmutable) id · indicator_id · periodo (p. ej. `2026-10`, `2026-Q3`) · valor_original (texto tal cual) · valor_normalizado · unidad · estado (provisional/definitivo/estimado) · fecha_publicación_organismo · fecha_captura · `revision_of` (id de la observación anterior si el organismo revisó el dato) · `fetch_run_id` · hash_payload.

Regla: si el organismo revisa un dato, **se inserta una nueva fila** con `revision_of`; la anterior se conserva. La vista "valor vigente" toma la última revisión.

**`commitment_indicators`** (n:m) relación compromiso–indicador con nota sobre el grado de relación (directa / contextual).

## 6. Investigador automático

| Tabla | Contenido |
|---|---|
| `sources` | nombre, entidad, partido, tipo, URL, método (API/RSS/sitemap/descarga/manual), frecuencia, última comprobación, resultado, errores, cobertura temporal, condiciones de acceso, robots_ok |
| `source_documents` | documento detectado: url, título, fecha, hash, estado de procesamiento, texto disponible (sí/no), licencia |
| `candidates` | ficha preliminar: tipo de declaración propuesto, texto, autor, partido, fecha, objetivo cuantitativo, plazo, categoría, posibles duplicados, motivo, confianza, `ai_run_id` |
| `coverage_log` | por fuente y periodo: qué se examinó, qué no, por qué (límites, bloqueos, derechos) |
| `ai_runs` | proveedor, modelo, tokens entrada/salida, coste estimado, fecha, tarea |

## 7. Operación, participación y auditoría

| Tabla | Contenido |
|---|---|
| `users` | email, nombre, rol (revisor/editor/admin), activo |
| `audit_log` | quién, cuándo, acción, entidad, valores antes/después (JSON). **Solo inserción.** |
| `corrections` | correcciones públicas: fecha, qué estaba mal, qué se corrigió, por qué |
| `suggestions` | tipo, texto, url_fuente, email (opcional, cifrado/borrado a los X días), ip_hash (solo antispam, caducidad corta), estado de moderación |
| `fetch_runs` | ejecuciones de conectores/tareas: inicio, fin, resultado, errores, nº de registros |
| `settings` | configuración (fecha de inicio de legislatura de referencia, etc.) |

## 8. Ampliaciones posteriores (migraciones 0008–0012)

| Migración | Cambio |
|---|---|
| 0008 | Sin ficha aprobada no hay observaciones; cambiar una ficha aprobada anula su aprobación; valor vigente por cadena de revisiones |
| 0009 | `statements.page_number`; página/minuto obligatorios en citas verificadas; evidencia aprobada para publicar; compromiso publicado solo cambia con corrección pública; vista `v_public_commitment_parties` |
| 0010 | Vista `v_public_methodologies`; la metodología debe ser del mismo tipo que el compromiso |
| 0011 | Tabla `boe_alerts`: alertas de la vigilancia del BOE (nombramientos, normas afectadas, derogaciones) con estado sugerido, siempre pendientes de revisión humana; no se borran |
| 0012 | Vistas `v_public_sources` (catálogo de fuentes, sin notas internas) y `v_public_corrections` |
