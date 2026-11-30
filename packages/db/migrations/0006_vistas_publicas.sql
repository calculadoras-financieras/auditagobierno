-- 0006 · Vistas de lectura. La web pública solo consulta estas vistas (nunca las tablas directamente).

-- Valor vigente de cada periodo: la última revisión capturada.
CREATE VIEW v_observations_current AS
SELECT * FROM (
  SELECT o.*,
         ROW_NUMBER() OVER (PARTITION BY o.indicator_id, o.period ORDER BY o.captured_at DESC, o.id DESC) AS rn,
         COUNT(*)     OVER (PARTITION BY o.indicator_id, o.period) AS revision_count
  FROM observations o
) WHERE rn = 1;

CREATE VIEW v_public_commitments AS
SELECT c.*
FROM commitments c
WHERE c.workflow_status = 'publicado' AND c.archived_at IS NULL;

CREATE VIEW v_public_statements AS
SELECT s.*
FROM statements s
JOIN v_public_commitments c ON c.id = s.commitment_id
WHERE s.approved_at IS NOT NULL
  AND s.verification_status IN ('verificado', 'fuente_secundaria');

CREATE VIEW v_public_evidences AS
SELECT DISTINCT e.*
FROM evidences e
WHERE e.approved_at IS NOT NULL
  AND (EXISTS (SELECT 1 FROM v_public_statements s WHERE s.evidence_id = e.id)
       OR EXISTS (SELECT 1 FROM commitment_evidences ce
                    JOIN v_public_commitments c ON c.id = ce.commitment_id
                   WHERE ce.evidence_id = e.id));

CREATE VIEW v_public_indicators AS
SELECT i.*
FROM indicators i
WHERE i.published_at IS NOT NULL AND i.active = 1;

CREATE VIEW v_public_evaluations AS
SELECT e.*, a.approved_by, a.approved_at
FROM evaluations e
JOIN evaluation_approvals a ON a.evaluation_id = e.id
JOIN v_public_commitments c ON c.id = e.commitment_id;

-- Recuento para la página de inicio. Sin compromisos publicados devuelve 0 filas,
-- y la web muestra un estado vacío (nunca cifras de relleno).
CREATE VIEW v_public_counts_by_party AS
SELECT p.id AS party_id, p.acronym, c.evaluation_status, COUNT(*) AS total
FROM v_public_commitments c
JOIN commitment_parties cp ON cp.commitment_id = c.id
JOIN parties p ON p.id = cp.party_id
GROUP BY p.id, p.acronym, c.evaluation_status;
