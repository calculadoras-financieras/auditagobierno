-- 0008 · Protección de las fichas metodológicas aprobadas
-- Si cambia el contenido de una ficha ya aprobada (definición, metodología, fuente, unidad…),
-- la aprobación y la publicación deben anularse en el mismo cambio: una ficha modificada
-- vuelve a necesitar revisión humana. Activar/desactivar o anotar la próxima publicación no la anula.

CREATE TRIGGER trg_indicators_ficha_change BEFORE UPDATE ON indicators
WHEN OLD.approved_at IS NOT NULL
 AND (NEW.name IS NOT OLD.name
      OR NEW.definition IS NOT OLD.definition
      OR NEW.organism IS NOT OLD.organism
      OR NEW.connector IS NOT OLD.connector
      OR NEW.source_series_code IS NOT OLD.source_series_code
      OR NEW.source_query IS NOT OLD.source_query
      OR NEW.source_url IS NOT OLD.source_url
      OR NEW.unit IS NOT OLD.unit
      OR NEW.periodicity IS NOT OLD.periodicity
      OR NEW.territorial_coverage IS NOT OLD.territorial_coverage
      OR NEW.methodology_text IS NOT OLD.methodology_text
      OR NEW.methodology_url IS NOT OLD.methodology_url)
 AND (NEW.approved_at IS NOT NULL OR NEW.published_at IS NOT NULL)
BEGIN
  SELECT RAISE(ABORT, 'La ficha aprobada ha cambiado: hay que anular su aprobación y publicación y volver a aprobarla');
END;

-- Las observaciones solo se capturan para indicadores con ficha aprobada (decisión T-024).
CREATE TRIGGER trg_observations_require_approved_indicator BEFORE INSERT ON observations
BEGIN
  SELECT RAISE(ABORT, 'No se capturan datos de un indicador sin ficha aprobada')
  WHERE NOT EXISTS (SELECT 1 FROM indicators WHERE id = NEW.indicator_id AND approved_at IS NOT NULL);
END;

-- Valor vigente = el último eslabón de la cadena de revisiones (ninguna observación lo revisa).
-- Si hubiera varios eslabones finales para un mismo periodo (capturas independientes), gana la captura más reciente.
CREATE INDEX idx_observations_revision_of ON observations(revision_of);

DROP VIEW v_observations_current;
CREATE VIEW v_observations_current AS
SELECT * FROM (
  SELECT o.*,
         ROW_NUMBER() OVER (PARTITION BY o.indicator_id, o.period ORDER BY o.captured_at DESC, o.id DESC) AS rn,
         (SELECT COUNT(*) FROM observations x WHERE x.indicator_id = o.indicator_id AND x.period = o.period) AS revision_count
  FROM observations o
  WHERE NOT EXISTS (SELECT 1 FROM observations r WHERE r.revision_of = o.id)
) WHERE rn = 1;
