-- 0014 · Limpieza de duplicados en la bandeja de candidatos (decisión del propietario, 01-12-2026):
-- una medida no se registra dos veces; las demás frases de la misma medida (o la misma medida repetida en otra página)
-- se conservan como DECLARACIONES ADICIONALES enlazadas a la principal. Solo añade una columna y reglas.

ALTER TABLE candidates ADD COLUMN duplicate_of_candidate TEXT REFERENCES candidates(id);
CREATE INDEX idx_candidates_dup ON candidates (duplicate_of_candidate);

-- El enlace solo puede apuntar a otro candidato del MISMO partido (nunca se atribuye a un partido lo que dijo otro),
-- que no sea él mismo ni, a su vez, una repetición (un solo nivel: todas apuntan a la principal).
CREATE TRIGGER trg_candidates_dup_same_party BEFORE UPDATE OF duplicate_of_candidate ON candidates
WHEN NEW.duplicate_of_candidate IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'Una repetición debe enlazar con otro candidato del mismo partido')
  WHERE NEW.duplicate_of_candidate = NEW.id
     OR NOT EXISTS (SELECT 1 FROM candidates p WHERE p.id = NEW.duplicate_of_candidate AND p.party_id = NEW.party_id);
  SELECT RAISE(ABORT, 'La declaración principal no puede ser, a su vez, una repetición')
  WHERE EXISTS (SELECT 1 FROM candidates p WHERE p.id = NEW.duplicate_of_candidate AND p.duplicate_of_candidate IS NOT NULL);
END;

-- Una revisión no se reescribe: el enlace tampoco cambia después de revisar.
CREATE TRIGGER trg_candidates_dup_final BEFORE UPDATE OF duplicate_of_candidate ON candidates
WHEN OLD.status <> 'pendiente' AND NEW.duplicate_of_candidate IS NOT OLD.duplicate_of_candidate
BEGIN
  SELECT RAISE(ABORT, 'Un candidato ya revisado no se puede volver a revisar');
END;

-- «Duplicado» exige saber de qué: un compromiso registrado, otro candidato principal o, en su defecto, el motivo.
DROP TRIGGER trg_candidates_reject_reason;
CREATE TRIGGER trg_candidates_reject_reason BEFORE UPDATE OF status ON candidates
WHEN (NEW.status = 'rechazado' AND length(trim(coalesce(NEW.review_note, ''))) < 5)
  OR (NEW.status = 'duplicado' AND NEW.possible_duplicate_of IS NULL AND NEW.duplicate_of_candidate IS NULL
      AND length(trim(coalesce(NEW.review_note, ''))) < 5)
BEGIN
  SELECT RAISE(ABORT, 'Para rechazar un candidato (o marcarlo como duplicado sin compromiso de referencia) hay que indicar el motivo');
END;
