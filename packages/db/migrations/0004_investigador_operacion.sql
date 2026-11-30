-- 0004 · Investigador automático, participación ciudadana y operación (auditoría, correcciones, ajustes)

CREATE TABLE sources (
  id                      TEXT PRIMARY KEY,
  name                    TEXT NOT NULL,
  entity                  TEXT NOT NULL,          -- organismo o entidad
  party_id                TEXT REFERENCES parties(id),
  source_type             TEXT NOT NULL CHECK (source_type IN (
                            'programa_electoral', 'web_oficial', 'youtube', 'debate', 'entrevista', 'mitin',
                            'discurso', 'rueda_prensa', 'publicacion_oficial', 'parlamento',
                            'documento_institucional', 'estadistica', 'boletin_oficial', 'rss', 'otro')),
  url                     TEXT NOT NULL,
  access_method           TEXT NOT NULL CHECK (access_method IN ('api', 'rss', 'sitemap', 'descarga', 'manual', 'html_permitido')),
  frequency               TEXT NOT NULL CHECK (frequency IN ('diaria', 'semanal', 'mensual', 'trimestral', 'anual', 'manual')),
  last_checked_at         TEXT,
  last_result             TEXT CHECK (last_result IS NULL OR last_result IN ('ok', 'sin_cambios', 'error', 'bloqueado')),
  last_error              TEXT,
  consecutive_errors      INTEGER NOT NULL DEFAULT 0,
  coverage_from           TEXT,
  coverage_to             TEXT,
  access_conditions       TEXT,                   -- condiciones de uso / licencia
  robots_allowed          INTEGER CHECK (robots_allowed IS NULL OR robots_allowed IN (0, 1)),
  active                  INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  notes                   TEXT,
  created_at              TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at              TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  -- No se automatiza una fuente cuyo robots.txt lo prohíbe.
  CHECK (NOT (active = 1 AND robots_allowed = 0 AND access_method = 'html_permitido'))
);

CREATE TABLE source_documents (
  id                 TEXT PRIMARY KEY,
  source_id          TEXT NOT NULL REFERENCES sources(id),
  url                TEXT NOT NULL,
  title              TEXT,
  published_at       TEXT,
  detected_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  content_sha256     TEXT,
  has_text           INTEGER NOT NULL DEFAULT 0 CHECK (has_text IN (0, 1)),
  text_storage_ref   TEXT,                        -- clave en R2 (solo si la licencia lo permite)
  license_note       TEXT,
  processing_status  TEXT NOT NULL DEFAULT 'detectado' CHECK (processing_status IN (
                       'detectado', 'texto_obtenido', 'analizado', 'error', 'descartado')),
  error              TEXT,
  UNIQUE (source_id, url, content_sha256)
);

CREATE TABLE ai_runs (
  id              TEXT PRIMARY KEY,
  provider        TEXT NOT NULL,
  model           TEXT NOT NULL,
  task            TEXT NOT NULL,
  input_tokens    INTEGER NOT NULL DEFAULT 0,
  output_tokens   INTEGER NOT NULL DEFAULT 0,
  cost_usd        REAL NOT NULL DEFAULT 0,
  status          TEXT NOT NULL DEFAULT 'en_curso' CHECK (status IN ('en_curso', 'ok', 'error', 'bloqueado_por_tope')),
  error           TEXT,
  started_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  finished_at     TEXT
);

-- Fichas preliminares propuestas por reglas o IA. Nunca son públicas.
CREATE TABLE candidates (
  id                     TEXT PRIMARY KEY,
  source_document_id     TEXT REFERENCES source_documents(id),
  proposed_kind          TEXT NOT NULL CHECK (proposed_kind IN (
                           'promesa_explicita', 'compromiso_condicionado', 'objetivo_general',
                           'intencion_politica', 'opinion', 'declaracion_descriptiva',
                           'propuesta_tercero', 'pregunta_entrevistador')),
  quote_text             TEXT NOT NULL,
  normalized_text        TEXT,
  author_name            TEXT,
  politician_id          TEXT REFERENCES politicians(id),
  party_id               TEXT REFERENCES parties(id),
  statement_date         TEXT,
  context                TEXT,
  quantitative_target    TEXT,
  deadline_text          TEXT,
  condition_text         TEXT,
  category_id            TEXT REFERENCES categories(id),
  possible_duplicate_of  TEXT REFERENCES commitments(id),
  confidence             REAL CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 1)),
  rationale              TEXT,
  extracted_by           TEXT NOT NULL CHECK (extracted_by IN ('regla', 'ia')),
  ai_run_id              TEXT REFERENCES ai_runs(id),
  status                 TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'aceptado', 'rechazado', 'duplicado')),
  reviewed_by            TEXT REFERENCES users(id),
  reviewed_at            TEXT,
  review_note            TEXT,
  resulting_statement_id TEXT REFERENCES statements(id),
  created_at             TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (extracted_by <> 'ia' OR ai_run_id IS NOT NULL),
  CHECK (status = 'pendiente' OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL))
);
CREATE INDEX idx_candidates_status ON candidates(status);

-- Registro de cobertura: qué se examinó y qué no (y por qué).
CREATE TABLE coverage_log (
  id                  TEXT PRIMARY KEY,
  source_id           TEXT NOT NULL REFERENCES sources(id),
  period_from         TEXT,
  period_to           TEXT,
  items_found         INTEGER NOT NULL DEFAULT 0,
  items_examined      INTEGER NOT NULL DEFAULT 0,
  items_not_examined  INTEGER NOT NULL DEFAULT 0,
  limitation_reason   TEXT,
  created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Buzón ciudadano: datos personales mínimos y con fecha de borrado.
CREATE TABLE suggestions (
  id                 TEXT PRIMARY KEY,
  kind               TEXT NOT NULL CHECK (kind IN (
                       'nueva_promesa', 'nueva_declaracion', 'video', 'entrevista', 'documento',
                       'correccion', 'nueva_estadistica', 'otro')),
  body               TEXT NOT NULL CHECK (length(body) BETWEEN 20 AND 5000),
  source_url         TEXT CHECK (source_url IS NULL OR length(source_url) <= 2000),
  contact_email      TEXT CHECK (contact_email IS NULL OR length(contact_email) <= 254),
  ip_hash            TEXT,                        -- solo antispam, se borra con purge_after
  status             TEXT NOT NULL DEFAULT 'nueva' CHECK (status IN ('nueva', 'en_revision', 'aceptada', 'rechazada', 'spam')),
  moderated_by       TEXT REFERENCES users(id),
  moderated_at       TEXT,
  moderation_note    TEXT,
  purge_after        TEXT NOT NULL,               -- fecha a partir de la cual se borran email e ip_hash
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX idx_suggestions_status ON suggestions(status);

-- Registro de auditoría: solo inserción (ver 0005).
CREATE TABLE audit_log (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  actor       TEXT NOT NULL,                      -- id de usuario o 'system:<tarea>'
  action      TEXT NOT NULL,                      -- 'aprobar', 'publicar', 'rechazar', 'corregir'…
  entity      TEXT NOT NULL,
  entity_id   TEXT NOT NULL,
  before_json TEXT CHECK (before_json IS NULL OR json_valid(before_json)),
  after_json  TEXT CHECK (after_json IS NULL OR json_valid(after_json)),
  note        TEXT
);
CREATE INDEX idx_audit_log_entity ON audit_log(entity, entity_id);

-- Correcciones públicas: solo inserción.
CREATE TABLE corrections (
  id            TEXT PRIMARY KEY,
  entity        TEXT NOT NULL,
  entity_id     TEXT NOT NULL,
  corrected_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  what_was      TEXT NOT NULL,
  what_is       TEXT NOT NULL,
  reason        TEXT NOT NULL,
  approved_by   TEXT NOT NULL REFERENCES users(id)
);

CREATE TABLE settings (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL,
  description TEXT NOT NULL,
  updated_by  TEXT,
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
