-- 0002 · Categorías, evidencias, compromisos, declaraciones y relaciones entre compromisos

CREATE TABLE categories (
  id          TEXT PRIMARY KEY,                   -- slug
  position    INTEGER NOT NULL UNIQUE,            -- orden de presentación (1–26)
  name        TEXT NOT NULL UNIQUE
);

CREATE TABLE subcategories (
  id           TEXT PRIMARY KEY,
  category_id  TEXT NOT NULL REFERENCES categories(id),
  name         TEXT NOT NULL,
  UNIQUE (category_id, name)
);

-- Evidencias: documento, vídeo, norma, estadística… que acredita algo.
-- La URL original y la huella no pueden cambiarse (ver 0005): una fuente caída se marca, no se sustituye.
CREATE TABLE evidences (
  id                 TEXT PRIMARY KEY,
  kind               TEXT NOT NULL CHECK (kind IN (
                       'video', 'entrevista', 'debate', 'programa_electoral', 'documento',
                       'publicacion', 'diario_sesiones', 'intervencion_parlamentaria',
                       'norma_juridica', 'estadistica_oficial')),
  original_url       TEXT NOT NULL,
  title              TEXT,
  author             TEXT,
  outlet_or_body     TEXT,                        -- organismo o medio
  published_date     TEXT,
  accessed_at        TEXT NOT NULL,               -- fecha de consulta
  relevant_excerpt   TEXT CHECK (relevant_excerpt IS NULL OR length(relevant_excerpt) <= 1500),
  time_seconds       INTEGER CHECK (time_seconds IS NULL OR time_seconds >= 0),
  transcript_ref     TEXT,                        -- clave en R2, solo si los derechos lo permiten
  sha256             TEXT CHECK (sha256 IS NULL OR (length(sha256) = 64 AND sha256 NOT GLOB '*[^0-9a-f]*')),
  archived_copy_url  TEXT,
  link_status        TEXT NOT NULL DEFAULT 'no_comprobado'
                       CHECK (link_status IN ('no_comprobado', 'ok', 'redirigido', 'no_disponible')),
  last_link_check_at TEXT,
  is_primary_source  INTEGER NOT NULL DEFAULT 1 CHECK (is_primary_source IN (0, 1)),
  license_note       TEXT,
  created_by         TEXT NOT NULL,               -- id de usuario o 'system:<tarea>'
  approved_by        TEXT REFERENCES users(id),
  approved_at        TEXT,
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK ((approved_by IS NULL) = (approved_at IS NULL))
);

-- Compromiso normalizado. El partido o partidos responsables van en commitment_parties.
-- origin: individual (A/B), compartido (C), acuerdo_coalicion (D), medida_gobierno (E).
-- Los "resultados generales de España" (F) son indicadores, no compromisos.
CREATE TABLE commitments (
  id                        TEXT PRIMARY KEY,
  public_code               TEXT NOT NULL UNIQUE, -- p. ej. PP-VIV-0001
  origin                    TEXT NOT NULL CHECK (origin IN ('individual', 'compartido', 'acuerdo_coalicion', 'medida_gobierno')),
  normalized_text           TEXT NOT NULL,
  category_id               TEXT NOT NULL REFERENCES categories(id),
  subcategory_id            TEXT REFERENCES subcategories(id),
  commitment_type           TEXT NOT NULL CHECK (commitment_type IN (
                              'legislativo', 'cuantitativo', 'cualitativo',
                              'presupuestario', 'administrativo', 'institucional')),
  objective                 TEXT,
  deadline_date             TEXT,
  deadline_text             TEXT,                 -- plazo tal como se formuló ("en la primera legislatura")
  territorial_scope         TEXT,
  competent_administration  TEXT NOT NULL DEFAULT 'desconocida' CHECK (competent_administration IN (
                              'estatal', 'autonomica', 'local', 'compartida', 'europea', 'desconocida')),
  responsibility            TEXT NOT NULL DEFAULT 'electoral' CHECK (responsibility IN ('electoral', 'ejecutiva', 'ambas')),
  condition_text            TEXT,                 -- si el compromiso es condicionado
  legislature_id            TEXT REFERENCES legislatures(id),
  evaluation_status         TEXT NOT NULL DEFAULT 'no_evaluable' CHECK (evaluation_status IN (
                              'cumplido', 'parcialmente_cumplido', 'en_ejecucion', 'incumplido',
                              'sin_avances_acreditados', 'no_evaluable', 'suspendido_retirado', 'modificado')),
  last_evaluated_at         TEXT,
  workflow_status           TEXT NOT NULL DEFAULT 'candidato' CHECK (workflow_status IN (
                              'candidato', 'en_revision', 'aprobado', 'publicado', 'rechazado', 'archivado')),
  created_by                TEXT NOT NULL,
  updated_by                TEXT,
  approved_by               TEXT REFERENCES users(id),
  approved_at               TEXT,
  published_at              TEXT,
  archived_at               TEXT,
  archive_reason            TEXT,
  created_at                TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at                TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK ((approved_by IS NULL) = (approved_at IS NULL)),
  CHECK (workflow_status NOT IN ('aprobado', 'publicado') OR approved_by IS NOT NULL),
  CHECK (workflow_status <> 'publicado' OR published_at IS NOT NULL),
  CHECK (workflow_status <> 'archivado' OR (archived_at IS NOT NULL AND archive_reason IS NOT NULL))
);
CREATE INDEX idx_commitments_category ON commitments(category_id);
CREATE INDEX idx_commitments_workflow ON commitments(workflow_status);
CREATE INDEX idx_commitments_status ON commitments(evaluation_status);

CREATE TABLE commitment_parties (
  commitment_id TEXT NOT NULL REFERENCES commitments(id),
  party_id      TEXT NOT NULL REFERENCES parties(id),
  role          TEXT NOT NULL DEFAULT 'autor' CHECK (role IN ('autor', 'firmante')),
  PRIMARY KEY (commitment_id, party_id)
);
CREATE INDEX idx_commitment_parties_party ON commitment_parties(party_id);

-- Cada declaración concreta. Varias declaraciones pueden respaldar un mismo compromiso.
CREATE TABLE statements (
  id                     TEXT PRIMARY KEY,
  commitment_id          TEXT REFERENCES commitments(id),
  politician_id          TEXT REFERENCES politicians(id),
  party_id               TEXT NOT NULL REFERENCES parties(id),
  quote_text             TEXT NOT NULL CHECK (length(quote_text) <= 1500),  -- cita literal breve
  statement_kind         TEXT NOT NULL CHECK (statement_kind IN (
                           'promesa_explicita', 'compromiso_condicionado', 'objetivo_general',
                           'intencion_politica', 'opinion', 'declaracion_descriptiva',
                           'propuesta_tercero', 'pregunta_entrevistador')),
  condition_text         TEXT,
  statement_date         TEXT,
  place                  TEXT,
  context                TEXT,
  evidence_id            TEXT REFERENCES evidences(id),
  time_start_seconds     INTEGER CHECK (time_start_seconds IS NULL OR time_start_seconds >= 0),
  time_end_seconds       INTEGER,
  extracted_by           TEXT NOT NULL CHECK (extracted_by IN ('humano', 'regla', 'ia')),
  ai_run_id              TEXT,
  extraction_confidence  REAL CHECK (extraction_confidence IS NULL OR (extraction_confidence >= 0 AND extraction_confidence <= 1)),
  verification_status    TEXT NOT NULL DEFAULT 'pendiente_fuente_primaria' CHECK (verification_status IN (
                           'pendiente_fuente_primaria', 'verificado', 'fuente_secundaria')),
  created_by             TEXT NOT NULL,
  approved_by            TEXT REFERENCES users(id),
  approved_at            TEXT,
  created_at             TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at             TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK ((approved_by IS NULL) = (approved_at IS NULL)),
  CHECK (statement_kind <> 'compromiso_condicionado' OR condition_text IS NOT NULL),
  CHECK (time_end_seconds IS NULL OR time_start_seconds IS NULL OR time_end_seconds >= time_start_seconds),
  CHECK (verification_status = 'pendiente_fuente_primaria' OR evidence_id IS NOT NULL)
);
CREATE INDEX idx_statements_commitment ON statements(commitment_id);
CREATE INDEX idx_statements_party ON statements(party_id);

CREATE TABLE commitment_evidences (
  commitment_id TEXT NOT NULL REFERENCES commitments(id),
  evidence_id   TEXT NOT NULL REFERENCES evidences(id),
  role          TEXT NOT NULL CHECK (role IN ('acredita_promesa', 'acredita_avance', 'acredita_incumplimiento', 'contexto')),
  note          TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (commitment_id, evidence_id, role)
);

-- Relaciones entre compromisos (comparador, duplicados, reformulaciones).
-- Una relación solo cuenta como confirmada si la confirma una persona.
CREATE TABLE commitment_relations (
  from_commitment_id TEXT NOT NULL REFERENCES commitments(id),
  to_commitment_id   TEXT NOT NULL REFERENCES commitments(id),
  relation           TEXT NOT NULL CHECK (relation IN ('equivalente', 'similar', 'duplicado', 'modifica_a', 'sustituye_a')),
  note               TEXT,
  proposed_by        TEXT NOT NULL,
  confirmed_by       TEXT REFERENCES users(id),
  confirmed_at       TEXT,
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (from_commitment_id, to_commitment_id, relation),
  CHECK (from_commitment_id <> to_commitment_id),
  CHECK ((confirmed_by IS NULL) = (confirmed_at IS NULL))
);

-- Historial público de cambios de cada compromiso (lo rellena un disparador, ver 0005).
CREATE TABLE commitment_history (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  commitment_id   TEXT NOT NULL REFERENCES commitments(id),
  changed_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  changed_by      TEXT,
  snapshot_before TEXT NOT NULL,
  snapshot_after  TEXT NOT NULL
);
CREATE INDEX idx_commitment_history_commitment ON commitment_history(commitment_id);
