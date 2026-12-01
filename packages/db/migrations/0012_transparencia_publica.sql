-- 0012 · Vistas públicas de transparencia: catálogo de fuentes vigiladas y correcciones publicadas.
-- La web solo lee vistas; las notas internas de las fuentes no se publican.

CREATE VIEW v_public_sources AS
SELECT s.id, s.name, s.entity, s.party_id, p.acronym AS party_acronym, s.source_type, s.url, s.access_method, s.frequency,
       s.last_checked_at, s.last_result, s.consecutive_errors, s.coverage_from, s.coverage_to, s.access_conditions, s.robots_allowed
FROM sources s
LEFT JOIN parties p ON p.id = s.party_id
WHERE s.active = 1;

CREATE VIEW v_public_corrections AS
SELECT c.id, c.entity, c.entity_id, c.corrected_at, c.what_was, c.what_is, c.reason,
       CASE WHEN c.entity = 'commitments' THEN (SELECT public_code FROM commitments WHERE id = c.entity_id) END AS public_code
FROM corrections c;
