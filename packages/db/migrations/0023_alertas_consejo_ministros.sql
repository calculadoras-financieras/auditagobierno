-- 0023 · Alertas de las referencias del Consejo de Ministros (La Moncloa), para revisión humana (Fase 13).
-- Como las del BOE, nunca cambian el estado de un compromiso: avisan de que hay algo que mirar.
--  · iniciativa_legislativa: proyecto o anteproyecto de ley, o real decreto-ley aprobado por el Consejo de Ministros.
--  · norma_afectada: el título cita una norma afectada por un compromiso con metodología aprobada.
CREATE TABLE cm_alerts (
  id             TEXT PRIMARY KEY,
  rule           TEXT NOT NULL CHECK (rule IN ('iniciativa_legislativa', 'norma_afectada')),
  cm_date        TEXT NOT NULL CHECK (cm_date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  ministry       TEXT NOT NULL,
  item_type      TEXT NOT NULL,
  title          TEXT NOT NULL CHECK (length(title) BETWEEN 5 AND 2000),
  url            TEXT NOT NULL CHECK (url LIKE 'https://www.lamoncloa.gob.es/%'),
  commitment_id  TEXT REFERENCES commitments(id),
  detail         TEXT,
  status         TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'revisada', 'descartada')),
  reviewed_by    TEXT REFERENCES users(id),
  reviewed_at    TEXT,
  review_note    TEXT,
  detected_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  fetch_run_id   TEXT REFERENCES fetch_runs(id),
  CHECK (status = 'pendiente' OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL))
);
-- Repetir la vigilancia es inocuo: el mismo asunto no genera dos alertas iguales.
CREATE UNIQUE INDEX idx_cm_alerts_unique ON cm_alerts (cm_date, title, rule, IFNULL(commitment_id, ''));
CREATE TRIGGER trg_cm_alerts_no_delete BEFORE DELETE ON cm_alerts
BEGIN SELECT RAISE(ABORT, 'Las alertas no se borran'); END;
CREATE TRIGGER trg_cm_alerts_review_once BEFORE UPDATE ON cm_alerts
WHEN OLD.status <> 'pendiente'
BEGIN SELECT RAISE(ABORT, 'Una alerta revisada o descartada no se modifica'); END;
