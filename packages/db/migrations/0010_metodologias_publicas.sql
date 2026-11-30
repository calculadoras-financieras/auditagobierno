-- 0010 · Metodologías visibles en la web
-- Solo la versión vigente (no sustituida) y aprobada de compromisos publicados.

CREATE VIEW v_public_methodologies AS
SELECT m.id, m.commitment_id, m.version, m.commitment_type, m.description_plain, m.formula_json, m.criteria_json,
       a.approved_at, a.approved_by
FROM methodologies m
JOIN methodology_approvals a ON a.methodology_id = m.id
JOIN v_public_commitments c ON c.id = m.commitment_id
WHERE m.superseded_by IS NULL;

-- La metodología debe ser del mismo tipo que el compromiso (no se mezclan metodologías).
CREATE TRIGGER trg_methodologies_type_matches BEFORE INSERT ON methodologies
BEGIN
  SELECT RAISE(ABORT, 'El tipo de la metodología no coincide con el del compromiso')
  WHERE (SELECT commitment_type FROM commitments WHERE id = NEW.commitment_id) IS NOT NEW.commitment_type;
END;
