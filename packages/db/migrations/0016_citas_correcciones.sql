-- 0016 · Citas que ocupan dos páginas y protección de las citas publicadas.
-- Solo añade una columna, reglas y amplía una vista pública. No modifica datos.

-- Página final de la cita (si continúa en la página siguiente). NULL = misma página.
ALTER TABLE statements ADD COLUMN page_end INTEGER CHECK (page_end IS NULL OR page_end > 0);

CREATE TRIGGER trg_statements_page_range_ins BEFORE INSERT ON statements
WHEN NEW.page_end IS NOT NULL AND (NEW.page_number IS NULL OR NEW.page_end <= NEW.page_number)
BEGIN
  SELECT RAISE(ABORT, 'La página final de una cita debe ser posterior a la inicial');
END;
CREATE TRIGGER trg_statements_page_range_upd BEFORE UPDATE OF page_number, page_end ON statements
WHEN NEW.page_end IS NOT NULL AND (NEW.page_number IS NULL OR NEW.page_end <= NEW.page_number)
BEGIN
  SELECT RAISE(ABORT, 'La página final de una cita debe ser posterior a la inicial');
END;

-- Una cita aprobada de un compromiso PUBLICADO solo cambia como corrección pública registrada en la misma operación
-- (igual que el propio compromiso desde la migración 0009).
CREATE TRIGGER trg_statements_published_change BEFORE UPDATE OF quote_text, page_number, page_end, time_start_seconds,
  statement_date, statement_kind, evidence_id, condition_text, context ON statements
WHEN OLD.approved_at IS NOT NULL
  AND EXISTS (SELECT 1 FROM commitments c WHERE c.id = OLD.commitment_id AND c.workflow_status = 'publicado')
BEGIN
  SELECT RAISE(ABORT, 'Una cita publicada solo se modifica mediante una corrección pública registrada')
  WHERE NOT EXISTS (
    SELECT 1 FROM corrections k
     WHERE k.entity = 'statements' AND k.entity_id = OLD.id
       AND k.corrected_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-5 seconds'));
END;

-- Vista pública de correcciones: también las de citas, con el código del compromiso al que pertenecen.
DROP VIEW v_public_corrections;
CREATE VIEW v_public_corrections AS
SELECT c.id, c.entity, c.entity_id, c.corrected_at, c.what_was, c.what_is, c.reason,
       CASE
         WHEN c.entity = 'commitments' THEN (SELECT public_code FROM commitments WHERE id = c.entity_id)
         WHEN c.entity = 'statements' THEN (SELECT m.public_code FROM statements s JOIN commitments m ON m.id = s.commitment_id WHERE s.id = c.entity_id)
       END AS public_code
FROM corrections c;
