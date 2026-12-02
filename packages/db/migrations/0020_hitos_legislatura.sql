-- 0020 · Hitos de la legislatura con fuente oficial propia (reloj de la legislatura y plazos).
-- Cada fecha (convocatoria, elecciones, constitución de las Cortes, investidura, toma de posesión, disolución)
-- se guarda con SU fuente oficial y con aprobación humana. Una fecha 'prevista' (fijada por una norma, p. ej. el
-- real decreto de convocatoria) pasa a 'ocurrido' con un registro NUEVO que apunta al anterior (revision_of).
-- Registro de solo inserción: nada se modifica ni se borra.
CREATE TABLE legislature_events (
  id             TEXT PRIMARY KEY,
  legislature_id TEXT NOT NULL REFERENCES legislatures(id),
  kind           TEXT NOT NULL CHECK (kind IN ('convocatoria', 'elecciones', 'constitucion_cortes', 'investidura', 'toma_posesion', 'disolucion')),
  event_date     TEXT NOT NULL CHECK (event_date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  status         TEXT NOT NULL CHECK (status IN ('previsto', 'ocurrido')),
  description    TEXT NOT NULL CHECK (length(description) BETWEEN 10 AND 500),
  source_title   TEXT NOT NULL CHECK (length(source_title) >= 10),
  source_url     TEXT NOT NULL CHECK (source_url LIKE 'https://%'),
  source_ref     TEXT,                          -- p. ej. BOE-A-2026-20742
  revision_of    TEXT REFERENCES legislature_events(id),
  approved_by    TEXT NOT NULL REFERENCES users(id),
  approved_at    TEXT NOT NULL,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX idx_legislature_events ON legislature_events (legislature_id, kind);

CREATE TRIGGER trg_legislature_events_rules BEFORE INSERT ON legislature_events
BEGIN
  SELECT RAISE(ABORT, 'Solo un editor o administrador activo aprueba hitos de la legislatura')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.approved_by AND role IN ('editor', 'admin') AND active = 1);
  SELECT RAISE(ABORT, 'La revisión debe ser del mismo hito y la misma legislatura')
  WHERE NEW.revision_of IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM legislature_events p WHERE p.id = NEW.revision_of AND p.kind = NEW.kind AND p.legislature_id = NEW.legislature_id);
  SELECT RAISE(ABORT, 'Ya hay un registro vigente de este hito: cree una revisión (revision_of)')
  WHERE NEW.revision_of IS NULL AND NEW.kind <> 'disolucion' AND EXISTS (
    SELECT 1 FROM legislature_events p WHERE p.legislature_id = NEW.legislature_id AND p.kind = NEW.kind);
  SELECT RAISE(ABORT, 'Ese registro ya tiene una revisión')
  WHERE NEW.revision_of IS NOT NULL AND EXISTS (SELECT 1 FROM legislature_events p WHERE p.revision_of = NEW.revision_of);
END;
CREATE TRIGGER trg_legislature_events_no_update BEFORE UPDATE ON legislature_events
BEGIN SELECT RAISE(ABORT, 'Los hitos de la legislatura no se modifican: cree una revisión'); END;
CREATE TRIGGER trg_legislature_events_no_delete BEFORE DELETE ON legislature_events
BEGIN SELECT RAISE(ABORT, 'Los hitos de la legislatura no se borran'); END;

-- Versión vigente de cada hito (la que no ha sido revisada por otra).
CREATE VIEW v_public_legislature_events AS
SELECT e.id, e.legislature_id, e.kind, e.event_date, e.status, e.description, e.source_title, e.source_url, e.source_ref, e.approved_at
FROM legislature_events e
WHERE NOT EXISTS (SELECT 1 FROM legislature_events r WHERE r.revision_of = e.id);
