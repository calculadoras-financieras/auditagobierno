-- 0001 · Contexto político: partidos, personas, legislaturas, gobiernos, ministerios, acuerdos
-- Diseñado para varios partidos y legislaturas sin cambios de estructura.
-- Fechas en ISO 8601 (texto). Claves de texto generadas por la aplicación (ULID) o slugs fijos.

CREATE TABLE users (
  id          TEXT PRIMARY KEY,
  email       TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name        TEXT NOT NULL,
  role        TEXT NOT NULL CHECK (role IN ('revisor', 'editor', 'admin')),
  active      INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE parties (
  id            TEXT PRIMARY KEY,                 -- slug estable: 'pp', 'vox'…
  acronym       TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  official_url  TEXT,
  display_color TEXT,                             -- color neutro de la plataforma, NO el corporativo
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE politicians (
  id          TEXT PRIMARY KEY,
  full_name   TEXT NOT NULL,
  party_id    TEXT REFERENCES parties(id),        -- afiliación actual (el histórico está en politician_roles)
  source_url  TEXT,                               -- fuente que identifica a la persona
  notes       TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Cargos a lo largo del tiempo. 'scope' permite marcar cargos territoriales (metodología §3).
CREATE TABLE politician_roles (
  id            TEXT PRIMARY KEY,
  politician_id TEXT NOT NULL REFERENCES politicians(id),
  party_id      TEXT REFERENCES parties(id),
  role_title    TEXT NOT NULL,                    -- "Presidente del partido", "Portavoz en el Congreso"…
  scope         TEXT NOT NULL CHECK (scope IN ('partido', 'nacional', 'autonomico', 'local', 'europeo')),
  is_spokesperson INTEGER NOT NULL DEFAULT 0 CHECK (is_spokesperson IN (0, 1)),
  start_date    TEXT,
  end_date      TEXT,
  source_url    TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);
CREATE INDEX idx_politician_roles_politician ON politician_roles(politician_id);

-- Una legislatura solo puede marcarse 'verificado' si tiene fuente oficial.
CREATE TABLE legislatures (
  id                       TEXT PRIMARY KEY,      -- 'XV', 'XVI'…
  number                   INTEGER NOT NULL UNIQUE,
  election_date            TEXT,
  cortes_constituted_date  TEXT,
  investiture_date         TEXT,
  inauguration_date        TEXT,                  -- toma de posesión
  start_date               TEXT,                  -- fecha de referencia para "antes/después"
  expected_end_date        TEXT,
  actual_end_date          TEXT,
  verification_status      TEXT NOT NULL DEFAULT 'hipotesis'
                             CHECK (verification_status IN ('hipotesis', 'verificado')),
  source_url               TEXT,
  notes                    TEXT,
  created_at               TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at               TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (verification_status = 'hipotesis' OR source_url IS NOT NULL)
);

CREATE TABLE governments (
  id                   TEXT PRIMARY KEY,
  legislature_id       TEXT NOT NULL REFERENCES legislatures(id),
  president_id         TEXT REFERENCES politicians(id),
  kind                 TEXT NOT NULL CHECK (kind IN ('monocolor', 'coalicion')),
  start_date           TEXT,
  end_date             TEXT,
  verification_status  TEXT NOT NULL DEFAULT 'hipotesis'
                         CHECK (verification_status IN ('hipotesis', 'verificado')),
  source_url           TEXT,                      -- BOE (nombramientos)
  notes                TEXT,
  created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (verification_status = 'hipotesis' OR source_url IS NOT NULL)
);

CREATE TABLE government_parties (
  government_id TEXT NOT NULL REFERENCES governments(id),
  party_id      TEXT NOT NULL REFERENCES parties(id),
  role          TEXT NOT NULL CHECK (role IN ('principal', 'socio', 'apoyo_externo')),
  PRIMARY KEY (government_id, party_id)
);

CREATE TABLE ministries (
  id              TEXT PRIMARY KEY,
  government_id   TEXT NOT NULL REFERENCES governments(id),
  name            TEXT NOT NULL,
  holder_id       TEXT REFERENCES politicians(id),
  holder_party_id TEXT REFERENCES parties(id),
  competences     TEXT,
  start_date      TEXT,
  end_date        TEXT,
  source_url      TEXT,
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX idx_ministries_government ON ministries(government_id);

CREATE TABLE coalition_agreements (
  id             TEXT PRIMARY KEY,
  government_id  TEXT REFERENCES governments(id),
  title          TEXT NOT NULL,
  signed_date    TEXT,
  document_url   TEXT,
  notes          TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE coalition_agreement_parties (
  agreement_id TEXT NOT NULL REFERENCES coalition_agreements(id),
  party_id     TEXT NOT NULL REFERENCES parties(id),
  PRIMARY KEY (agreement_id, party_id)
);
