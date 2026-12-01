-- 0013 · Fase 14: bandeja de revisión de candidatos (detectados por el buscador de reglas, Fase 13).
-- Solo añade columnas, índices y reglas; no borra ni modifica datos existentes.

-- Origen exacto de cada candidato: documento (evidencia ya aprobada), página y número de medida del programa.
ALTER TABLE candidates ADD COLUMN evidence_id TEXT REFERENCES evidences(id);
ALTER TABLE candidates ADD COLUMN page_number INTEGER CHECK (page_number IS NULL OR page_number > 0);
ALTER TABLE candidates ADD COLUMN measure TEXT;

CREATE INDEX idx_candidates_review ON candidates (status, party_id, category_id);
CREATE INDEX idx_candidates_measure ON candidates (evidence_id, page_number, measure);

-- La cita de un candidato es literal: no se edita nunca.
CREATE TRIGGER trg_candidates_quote_immutable BEFORE UPDATE OF quote_text ON candidates
WHEN NEW.quote_text IS NOT OLD.quote_text
BEGIN
  SELECT RAISE(ABORT, 'La cita de un candidato es literal y no se puede modificar');
END;

-- Solo revisa un usuario activo (cualquier rol: revisar un candidato no publica nada).
CREATE TRIGGER trg_candidates_reviewer BEFORE UPDATE OF status ON candidates
WHEN NEW.status <> 'pendiente'
BEGIN
  SELECT RAISE(ABORT, 'El candidato debe revisarlo un usuario activo')
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.reviewed_by AND active = 1);
END;

-- Rechazar exige el motivo; marcar como duplicado exige indicar de qué compromiso o explicarlo.
CREATE TRIGGER trg_candidates_reject_reason BEFORE UPDATE OF status ON candidates
WHEN (NEW.status = 'rechazado' AND length(trim(coalesce(NEW.review_note, ''))) < 5)
  OR (NEW.status = 'duplicado' AND NEW.possible_duplicate_of IS NULL AND length(trim(coalesce(NEW.review_note, ''))) < 5)
BEGIN
  SELECT RAISE(ABORT, 'Para rechazar un candidato (o marcarlo como duplicado sin compromiso de referencia) hay que indicar el motivo');
END;

-- Una revisión no se reescribe: un candidato ya revisado no cambia de estado, revisor, fecha ni nota.
-- (Solo puede completarse después el enlace a la declaración resultante.)
CREATE TRIGGER trg_candidates_review_final BEFORE UPDATE ON candidates
WHEN OLD.status <> 'pendiente' AND (
  NEW.status IS NOT OLD.status OR NEW.reviewed_by IS NOT OLD.reviewed_by OR NEW.reviewed_at IS NOT OLD.reviewed_at
  OR NEW.review_note IS NOT OLD.review_note OR NEW.possible_duplicate_of IS NOT OLD.possible_duplicate_of
)
BEGIN
  SELECT RAISE(ABORT, 'Un candidato ya revisado no se puede volver a revisar');
END;

-- Los candidatos nunca se borran (queda constancia de lo detectado y de lo descartado).
CREATE TRIGGER trg_candidates_no_delete BEFORE DELETE ON candidates
BEGIN
  SELECT RAISE(ABORT, 'Los candidatos no se borran: se rechazan con su motivo');
END;
