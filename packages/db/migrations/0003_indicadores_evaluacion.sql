-- 0003 · Indicadores, observaciones (históricos inmutables), metodologías y evaluaciones

CREATE TABLE indicators (
  id                    TEXT PRIMARY KEY,         -- slug: 'ine-ipc-variacion-anual'
  name                  TEXT NOT NULL,
  definition            TEXT NOT NULL,
  organism              TEXT NOT NULL,            -- 'INE', 'Eurostat', 'Banco de España'…
  connector             TEXT NOT NULL,            -- id del conector: 'ine', 'eurostat', 'boe', 'manual'…
  source_series_code    TEXT,                     -- código actual de serie/tabla/dataset
  source_query          TEXT,                     -- parámetros de consulta (JSON) para el conector
  source_url            TEXT,
  unit                  TEXT NOT NULL,
  periodicity           TEXT NOT NULL CHECK (periodicity IN ('diaria', 'mensual', 'trimestral', 'semestral', 'anual', 'irregular')),
  territorial_coverage  TEXT NOT NULL DEFAULT 'España',
  methodology_text      TEXT,
  methodology_url       TEXT,
  category_id           TEXT REFERENCES categories(id),
  next_expected_release TEXT,                     -- según calendario del organismo
  active                INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  approved_by           TEXT REFERENCES users(id),
  approved_at           TEXT,
  published_at          TEXT,
  created_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (source_query IS NULL OR json_valid(source_query)),
  CHECK ((approved_by IS NULL) = (approved_at IS NULL)),
  -- Un indicador solo se publica con aprobación, fuente y ficha metodológica.
  CHECK (published_at IS NULL OR (approved_by IS NOT NULL AND source_url IS NOT NULL AND methodology_text IS NOT NULL))
);

-- Relaciones entre indicadores: misma magnitud en otro organismo (INE vs Eurostat)
-- o enlace entre series por cambio de base (p. ej. IPC base 2021 → base 2025).
CREATE TABLE indicator_relations (
  indicator_a          TEXT NOT NULL REFERENCES indicators(id),
  indicator_b          TEXT NOT NULL REFERENCES indicators(id),
  relation             TEXT NOT NULL CHECK (relation IN ('misma_magnitud_otra_fuente', 'enlace_cambio_base', 'componente_de')),
  methodological_note  TEXT NOT NULL,
  link_factor          REAL,                      -- coeficiente de enlace oficial, si existe
  source_url           TEXT,
  created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (indicator_a, indicator_b, relation),
  CHECK (indicator_a <> indicator_b)
);

CREATE TABLE fetch_runs (
  id               TEXT PRIMARY KEY,
  job              TEXT NOT NULL,                 -- 'connector:ine', 'research:pp-sitemap'…
  started_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  finished_at      TEXT,
  status           TEXT NOT NULL DEFAULT 'en_curso' CHECK (status IN ('en_curso', 'ok', 'parcial', 'error')),
  attempt          INTEGER NOT NULL DEFAULT 1,
  records_read     INTEGER NOT NULL DEFAULT 0,
  records_written  INTEGER NOT NULL DEFAULT 0,
  error            TEXT
);
CREATE INDEX idx_fetch_runs_job ON fetch_runs(job, started_at);

-- Observaciones: NUNCA se modifican ni se borran (ver 0005).
-- Si el organismo revisa un dato, se inserta una fila nueva con revision_of.
CREATE TABLE observations (
  id                   TEXT PRIMARY KEY,
  indicator_id         TEXT NOT NULL REFERENCES indicators(id),
  period               TEXT NOT NULL CHECK (
                         period GLOB '[12][0-9][0-9][0-9]' OR
                         period GLOB '[12][0-9][0-9][0-9]-S[12]' OR
                         period GLOB '[12][0-9][0-9][0-9]-Q[1-4]' OR
                         period GLOB '[12][0-9][0-9][0-9]-[01][0-9]' OR
                         period GLOB '[12][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'),
  period_start         TEXT NOT NULL,
  period_end           TEXT NOT NULL,
  value_original       TEXT NOT NULL,             -- valor tal cual lo publica el organismo
  value_numeric        REAL,                      -- valor normalizado (NULL si secreto o no numérico)
  unit                 TEXT NOT NULL,
  data_status          TEXT NOT NULL DEFAULT 'desconocido' CHECK (data_status IN (
                         'provisional', 'definitivo', 'avance', 'estimado', 'confidencial', 'desconocido')),
  source_series_code   TEXT NOT NULL,             -- código exacto usado en esa captura
  source_published_at  TEXT,
  captured_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  revision_of          TEXT REFERENCES observations(id),
  fetch_run_id         TEXT REFERENCES fetch_runs(id),
  payload_sha256       TEXT,
  CHECK (period_end >= period_start),
  UNIQUE (indicator_id, period, value_original, data_status, source_series_code)
);
CREATE INDEX idx_observations_indicator_period ON observations(indicator_id, period, captured_at);

CREATE TABLE commitment_indicators (
  commitment_id TEXT NOT NULL REFERENCES commitments(id),
  indicator_id  TEXT NOT NULL REFERENCES indicators(id),
  relation      TEXT NOT NULL CHECK (relation IN ('directa', 'contextual')),
  note          TEXT,
  PRIMARY KEY (commitment_id, indicator_id)
);

-- Metodología de evaluación de cada compromiso (versionada).
-- Una vez aprobada, no se puede editar: se crea una versión nueva (ver 0005).
CREATE TABLE methodologies (
  id                 TEXT PRIMARY KEY,
  commitment_id      TEXT NOT NULL REFERENCES commitments(id),
  version            INTEGER NOT NULL CHECK (version >= 1),
  commitment_type    TEXT NOT NULL CHECK (commitment_type IN (
                       'legislativo', 'cuantitativo', 'cualitativo',
                       'presupuestario', 'administrativo', 'institucional')),
  description_plain  TEXT NOT NULL,               -- explicación en lenguaje claro (pública)
  formula_json       TEXT,                        -- fórmula estructurada, interpretada por código determinista
  criteria_json      TEXT,                        -- criterios para cada estado
  superseded_by      TEXT REFERENCES methodologies(id),
  created_by         TEXT NOT NULL,
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (commitment_id, version),
  CHECK (formula_json IS NULL OR json_valid(formula_json)),
  CHECK (criteria_json IS NULL OR json_valid(criteria_json))
);

CREATE TABLE methodology_approvals (
  methodology_id TEXT PRIMARY KEY REFERENCES methodologies(id),
  approved_by    TEXT NOT NULL REFERENCES users(id),
  approved_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Evaluaciones: histórico inmutable. La aprobación va en evaluation_approvals.
CREATE TABLE evaluations (
  id                      TEXT PRIMARY KEY,
  commitment_id           TEXT NOT NULL REFERENCES commitments(id),
  methodology_id          TEXT NOT NULL REFERENCES methodologies(id),
  evaluated_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  status                  TEXT NOT NULL CHECK (status IN (
                            'cumplido', 'parcialmente_cumplido', 'en_ejecucion', 'incumplido',
                            'sin_avances_acreditados', 'no_evaluable', 'suspendido_retirado', 'modificado')),
  baseline_value          REAL,
  target_value            REAL,
  current_value           REAL,
  unit                    TEXT,
  data_reference_date     TEXT,
  source_observation_id   TEXT REFERENCES observations(id),
  progress_pct            REAL,                   -- NULL si la fórmula no es válida o faltan datos
  linear_reference_value  REAL,                   -- referencia lineal: NO es una predicción
  justification           TEXT NOT NULL,
  evaluated_by            TEXT NOT NULL,          -- usuario o 'system:motor'
  -- Nunca un porcentaje sin datos completos (metodología §4.1).
  CHECK (progress_pct IS NULL OR (
           baseline_value IS NOT NULL AND target_value IS NOT NULL AND current_value IS NOT NULL
           AND unit IS NOT NULL AND data_reference_date IS NOT NULL AND target_value <> baseline_value)),
  CHECK (linear_reference_value IS NULL OR (baseline_value IS NOT NULL AND target_value IS NOT NULL))
);
CREATE INDEX idx_evaluations_commitment ON evaluations(commitment_id, evaluated_at);

CREATE TABLE evaluation_evidences (
  evaluation_id TEXT NOT NULL REFERENCES evaluations(id),
  evidence_id   TEXT NOT NULL REFERENCES evidences(id),
  PRIMARY KEY (evaluation_id, evidence_id)
);

CREATE TABLE evaluation_approvals (
  evaluation_id TEXT PRIMARY KEY REFERENCES evaluations(id),
  approved_by   TEXT NOT NULL REFERENCES users(id),
  approved_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
