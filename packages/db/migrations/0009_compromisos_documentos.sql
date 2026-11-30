-- 0009 · Localización de citas en documentos y protección de compromisos publicados

-- Página del documento donde está la cita (programas electorales, diarios de sesiones…).
ALTER TABLE statements ADD COLUMN page_number INTEGER CHECK (page_number IS NULL OR page_number > 0);

-- Una cita de un documento debe indicar su página; una de vídeo, su minuto (si se aprueba como verificada).
CREATE TRIGGER trg_statements_locator BEFORE UPDATE OF approved_by ON statements
WHEN NEW.approved_by IS NOT NULL AND NEW.verification_status = 'verificado'
BEGIN
  SELECT RAISE(ABORT, 'Una cita verificada de un documento debe indicar la página')
  WHERE NEW.page_number IS NULL
    AND (SELECT kind FROM evidences WHERE id = NEW.evidence_id) IN ('programa_electoral', 'documento', 'diario_sesiones', 'publicacion', 'norma_juridica');
  SELECT RAISE(ABORT, 'Una cita verificada de un vídeo debe indicar el minuto')
  WHERE NEW.time_start_seconds IS NULL
    AND (SELECT kind FROM evidences WHERE id = NEW.evidence_id) IN ('video', 'debate', 'entrevista');
END;

CREATE TRIGGER trg_statements_locator_ins BEFORE INSERT ON statements
WHEN NEW.approved_by IS NOT NULL AND NEW.verification_status = 'verificado'
BEGIN
  SELECT RAISE(ABORT, 'Una cita verificada de un documento debe indicar la página')
  WHERE NEW.page_number IS NULL
    AND (SELECT kind FROM evidences WHERE id = NEW.evidence_id) IN ('programa_electoral', 'documento', 'diario_sesiones', 'publicacion', 'norma_juridica');
  SELECT RAISE(ABORT, 'Una cita verificada de un vídeo debe indicar el minuto')
  WHERE NEW.time_start_seconds IS NULL
    AND (SELECT kind FROM evidences WHERE id = NEW.evidence_id) IN ('video', 'debate', 'entrevista');
END;

-- Para publicar, la evidencia de cada declaración también debe estar aprobada.
CREATE TRIGGER trg_commitments_publish_evidence BEFORE UPDATE OF workflow_status ON commitments
WHEN NEW.workflow_status = 'publicado' AND OLD.workflow_status <> 'publicado'
BEGIN
  SELECT RAISE(ABORT, 'Hay declaraciones del compromiso cuya evidencia no está aprobada')
  WHERE EXISTS (
    SELECT 1 FROM statements s JOIN evidences e ON e.id = s.evidence_id
     WHERE s.commitment_id = NEW.id AND s.approved_at IS NOT NULL AND e.approved_at IS NULL);
END;

-- Los textos de un compromiso publicado solo cambian como corrección documentada:
-- el cambio debe ir acompañado de una entrada en `corrections` registrada justo antes (misma operación).
CREATE TRIGGER trg_commitments_published_change BEFORE UPDATE OF normalized_text, objective, deadline_date, deadline_text,
  commitment_type, category_id, origin, condition_text, competent_administration, responsibility ON commitments
WHEN OLD.workflow_status = 'publicado'
BEGIN
  SELECT RAISE(ABORT, 'Un compromiso publicado solo se modifica mediante una corrección pública registrada')
  WHERE NOT EXISTS (
    SELECT 1 FROM corrections c
     WHERE c.entity = 'commitments' AND c.entity_id = OLD.id
       AND c.corrected_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-5 seconds'));
END;

-- Vista pública con todo lo que necesita la ficha de un compromiso.
CREATE VIEW v_public_commitment_parties AS
SELECT cp.commitment_id, cp.role, p.id AS party_id, p.acronym, p.name
FROM commitment_parties cp
JOIN v_public_commitments c ON c.id = cp.commitment_id
JOIN parties p ON p.id = cp.party_id;
