-- 0017 · Preselección de candidatos por el asistente (decisiones M-025 y M-026 del propietario).
-- La preselección NO revisa ni publica nada: solo clasifica las frases pendientes para que el propietario
-- vea primero las dudosas. El estado del candidato (aceptado, rechazado…) lo sigue fijando una persona.
-- Solo añade columnas y reglas. No modifica datos.

-- clara  = promesa clara: hay una ficha preparada (en revisión) que la recoge.
-- dudosa = necesita una decisión humana; el motivo es obligatorio.
-- vaga   = intención sin objetivo comprobable: se muestra como contexto de la ficha concreta indicada,
--          o, si no hay ninguna, se propone descartarla (con motivo).
ALTER TABLE candidates ADD COLUMN triage TEXT CHECK (triage IS NULL OR triage IN ('clara', 'dudosa', 'vaga'));
ALTER TABLE candidates ADD COLUMN triage_note TEXT CHECK (triage_note IS NULL OR length(triage_note) <= 1000);
ALTER TABLE candidates ADD COLUMN triage_commitment TEXT REFERENCES commitments(id);

CREATE TRIGGER trg_candidates_triage_rules BEFORE UPDATE OF triage, triage_note, triage_commitment ON candidates
BEGIN
  SELECT RAISE(ABORT, 'Un candidato ya revisado no se puede volver a clasificar')
  WHERE OLD.status <> 'pendiente';
  SELECT RAISE(ABORT, 'Una promesa clara debe indicar la ficha preparada que la recoge')
  WHERE NEW.triage = 'clara' AND NEW.triage_commitment IS NULL;
  SELECT RAISE(ABORT, 'Indica el motivo de la duda o del descarte propuesto')
  WHERE (NEW.triage = 'dudosa' OR (NEW.triage = 'vaga' AND NEW.triage_commitment IS NULL))
    AND (NEW.triage_note IS NULL OR length(trim(NEW.triage_note)) < 5);
  SELECT RAISE(ABORT, 'Una frase dudosa no se asigna a ninguna ficha')
  WHERE NEW.triage = 'dudosa' AND NEW.triage_commitment IS NOT NULL;
  SELECT RAISE(ABORT, 'La ficha indicada no es de este partido')
  WHERE NEW.triage_commitment IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM commitment_parties cp WHERE cp.commitment_id = NEW.triage_commitment AND cp.party_id = NEW.party_id);
  SELECT RAISE(ABORT, 'Solo se preselecciona hacia fichas aún no publicadas')
  WHERE NEW.triage_commitment IS NOT NULL AND NEW.triage_commitment IS NOT OLD.triage_commitment
    AND (SELECT workflow_status FROM commitments WHERE id = NEW.triage_commitment) NOT IN ('candidato', 'en_revision');
END;
