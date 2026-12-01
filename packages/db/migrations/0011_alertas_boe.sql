-- 0011 · Alertas del BOE para revisión humana
-- La vigilancia automática NUNCA cambia el estado de un compromiso ni verifica una legislatura:
-- solo deja aquí lo que ha encontrado, con el estado que sugiere, para que una persona lo revise.

CREATE TABLE boe_alerts (
  id               TEXT PRIMARY KEY,
  rule             TEXT NOT NULL CHECK (rule IN ('nombramiento_presidente', 'nombramiento_ministro', 'norma_afectada', 'derogacion')),
  boe_id           TEXT NOT NULL,                  -- identificador del BOE de la disposición
  publication_date TEXT,                           -- AAAA-MM-DD
  title            TEXT NOT NULL,
  url_html         TEXT,
  url_pdf          TEXT,
  commitment_id    TEXT REFERENCES commitments(id),
  suggested_status TEXT CHECK (suggested_status IS NULL OR suggested_status IN (
                     'cumplido', 'parcialmente_cumplido', 'en_ejecucion', 'incumplido',
                     'sin_avances_acreditados', 'no_evaluable', 'suspendido_retirado', 'modificado')),
  detail           TEXT,
  status           TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'revisada', 'descartada')),
  reviewed_by      TEXT REFERENCES users(id),
  reviewed_at      TEXT,
  review_note      TEXT,
  detected_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  fetch_run_id     TEXT REFERENCES fetch_runs(id),
  CHECK (status = 'pendiente' OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL))
);
-- Una misma disposición no genera dos alertas iguales (repetir la vigilancia es inocuo).
CREATE UNIQUE INDEX idx_boe_alerts_unique ON boe_alerts(boe_id, rule, IFNULL(commitment_id, ''));
CREATE INDEX idx_boe_alerts_status ON boe_alerts(status);

CREATE TRIGGER trg_boe_alerts_no_delete BEFORE DELETE ON boe_alerts
BEGIN
  SELECT RAISE(ABORT, 'Las alertas no se borran: se marcan como revisadas o descartadas');
END;
