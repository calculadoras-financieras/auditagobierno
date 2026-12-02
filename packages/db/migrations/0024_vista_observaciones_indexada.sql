-- 0024 · Vista de observaciones vigentes reescrita para que use índices (rendimiento, Fase 17).
-- Antes (0008) calculaba ROW_NUMBER() sobre TODAS las observaciones en cada consulta, aunque se pidiera un solo
-- indicador. Mismo criterio exacto que 0008:
--   1) se descartan las observaciones que ya tienen una revisión (revision_of apunta a ellas);
--   2) de las restantes, la vigente es la capturada más tarde (y, a igual momento, la de id mayor).
-- Ahora con NOT EXISTS, para que la base de datos pueda filtrar primero por indicador y periodo con sus índices.
-- Solo cambian la vista y un índice: no se toca ningún dato. Columnas idénticas (rn siempre vale 1).
CREATE INDEX IF NOT EXISTS idx_observations_revision_of ON observations(revision_of);
DROP VIEW v_observations_current;
CREATE VIEW v_observations_current AS
SELECT o.*,
       1 AS rn,
       (SELECT COUNT(*) FROM observations x WHERE x.indicator_id = o.indicator_id AND x.period = o.period) AS revision_count
FROM observations o
WHERE NOT EXISTS (SELECT 1 FROM observations r WHERE r.revision_of = o.id)
  AND NOT EXISTS (
    SELECT 1 FROM observations n
     WHERE n.indicator_id = o.indicator_id AND n.period = o.period
       AND (n.captured_at > o.captured_at OR (n.captured_at = o.captured_at AND n.id > o.id))
       AND NOT EXISTS (SELECT 1 FROM observations r2 WHERE r2.revision_of = n.id));
