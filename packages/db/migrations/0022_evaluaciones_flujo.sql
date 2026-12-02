-- 0022 · Flujo de evaluación de compromisos (propuesta → revisión humana → aprobación o rechazo).
-- Reglas nuevas (las de 0005 siguen: evaluaciones de solo inserción, metodología aprobada y vigente, el estado del
-- compromiso solo cambia al aprobar una evaluación):
--  · Ningún estado distinto de «no evaluable» antes de la toma de posesión del Gobierno anotada como hito ocurrido
--    (metodología §10.1, M-031: la evaluación empieza ese día).
--  · Para aprobar un estado que afirma algo (cumplido, en ejecución, incumplido…) hace falta al menos una prueba
--    vinculada y aprobada. «Sin avances acreditados» y «no evaluable» no necesitan prueba (afirman ausencia).
--  · Una propuesta rechazada no se puede aprobar, y una aprobada no se puede rechazar. Nada se modifica ni se borra.

CREATE TRIGGER trg_evaluations_after_inauguration BEFORE INSERT ON evaluations
WHEN NEW.status <> 'no_evaluable'
BEGIN
  SELECT RAISE(ABORT, 'No se puede evaluar antes de la toma de posesión del Gobierno (hito del BOE en Legislatura)')
  WHERE NOT EXISTS (
    SELECT 1 FROM v_public_legislature_events e
     WHERE e.kind = 'toma_posesion' AND e.status = 'ocurrido'
       AND e.legislature_id = (SELECT value FROM settings WHERE key = 'legislatura_referencia')
       AND substr(NEW.evaluated_at, 1, 10) >= e.event_date);
END;

CREATE TABLE evaluation_rejections (
  evaluation_id TEXT PRIMARY KEY REFERENCES evaluations(id),
  rejected_by   TEXT NOT NULL REFERENCES users(id),
  rejected_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  reason        TEXT NOT NULL CHECK (length(reason) BETWEEN 5 AND 1000)
);

CREATE TRIGGER trg_evaluation_rejections_rules BEFORE INSERT ON evaluation_rejections
BEGIN
  SELECT RAISE(ABORT, 'Solo un editor o administrador activo puede rechazar')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.rejected_by AND role IN ('editor', 'admin') AND active = 1);
  SELECT RAISE(ABORT, 'Esa evaluación ya está aprobada')
  WHERE EXISTS (SELECT 1 FROM evaluation_approvals WHERE evaluation_id = NEW.evaluation_id);
END;
CREATE TRIGGER trg_evaluation_rejections_no_update BEFORE UPDATE ON evaluation_rejections
BEGIN SELECT RAISE(ABORT, 'Los rechazos no se modifican'); END;
CREATE TRIGGER trg_evaluation_rejections_no_delete BEFORE DELETE ON evaluation_rejections
BEGIN SELECT RAISE(ABORT, 'Los rechazos no se borran'); END;

CREATE TRIGGER trg_evaluation_approvals_rules BEFORE INSERT ON evaluation_approvals
BEGIN
  SELECT RAISE(ABORT, 'Esa evaluación fue rechazada')
  WHERE EXISTS (SELECT 1 FROM evaluation_rejections WHERE evaluation_id = NEW.evaluation_id);
  SELECT RAISE(ABORT, 'Este estado necesita al menos una prueba oficial aprobada')
  WHERE (SELECT status FROM evaluations WHERE id = NEW.evaluation_id) NOT IN ('no_evaluable', 'sin_avances_acreditados')
    AND NOT EXISTS (SELECT 1 FROM evaluation_evidences ee JOIN evidences ev ON ev.id = ee.evidence_id
                     WHERE ee.evaluation_id = NEW.evaluation_id AND ev.approved_at IS NOT NULL);
  SELECT RAISE(ABORT, 'Hay pruebas de esta evaluación sin aprobar')
  WHERE EXISTS (SELECT 1 FROM evaluation_evidences ee JOIN evidences ev ON ev.id = ee.evidence_id
                 WHERE ee.evaluation_id = NEW.evaluation_id AND ev.approved_at IS NULL);
END;

CREATE TRIGGER trg_evaluation_evidences_frozen BEFORE INSERT ON evaluation_evidences
BEGIN
  SELECT RAISE(ABORT, 'La evaluación ya está decidida: no se le añaden pruebas')
  WHERE EXISTS (SELECT 1 FROM evaluation_approvals WHERE evaluation_id = NEW.evaluation_id)
     OR EXISTS (SELECT 1 FROM evaluation_rejections WHERE evaluation_id = NEW.evaluation_id);
END;
CREATE TRIGGER trg_evaluation_evidences_no_delete BEFORE DELETE ON evaluation_evidences
BEGIN SELECT RAISE(ABORT, 'Las pruebas de una evaluación no se borran'); END;

-- Propuestas pendientes de revisión humana.
CREATE VIEW v_pending_evaluations AS
SELECT e.*, c.public_code, c.normalized_text, c.evaluation_status AS current_status
FROM evaluations e JOIN commitments c ON c.id = e.commitment_id
WHERE NOT EXISTS (SELECT 1 FROM evaluation_approvals a WHERE a.evaluation_id = e.id)
  AND NOT EXISTS (SELECT 1 FROM evaluation_rejections r WHERE r.evaluation_id = e.id);

-- Pruebas de las evaluaciones publicadas (para el historial de cada ficha).
CREATE VIEW v_public_evaluation_evidences AS
SELECT ee.evaluation_id, ev.id AS evidence_id, ev.kind, ev.original_url, ev.title, ev.outlet_or_body, ev.published_date,
       ev.relevant_excerpt, ev.archived_copy_url
FROM evaluation_evidences ee
JOIN v_public_evaluations pe ON pe.id = ee.evaluation_id
JOIN evidences ev ON ev.id = ee.evidence_id
WHERE ev.approved_at IS NOT NULL;
