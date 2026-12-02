// Consultas de indicadores para la web pública. Solo usa vistas públicas (v_public_*, v_observations_current).
import { midDate, type ChartPoint } from './chart.ts';
import { isProvisional } from './format.ts';

export interface PublicIndicator {
  id: string;
  name: string;
  definition: string;
  organism: string;
  source_series_code: string | null;
  source_url: string | null;
  unit: string;
  periodicity: string;
  territorial_coverage: string;
  methodology_text: string | null;
  methodology_url: string | null;
  category_id: string | null;
  category_name: string | null;
  approved_at: string | null;
  published_at: string | null;
}

export interface ObservationPoint {
  period: string;
  period_start: string;
  period_end: string;
  value_original: string;
  value_numeric: number | null;
  data_status: string;
  captured_at: string;
  revision_count: number;
  source_published_at: string | null;
}

export interface IndicatorSummary extends PublicIndicator {
  last_period: string | null;
  last_value: string | null;
  last_status: string | null;
  last_captured_at: string | null;
  observations: number;
}

export interface Relation {
  other_id: string;
  other_name: string;
  other_organism: string;
  relation: string;
  methodological_note: string;
}

const INDICATOR_COLUMNS = `i.id, i.name, i.definition, i.organism, i.source_series_code, i.source_url, i.unit, i.periodicity,
  i.territorial_coverage, i.methodology_text, i.methodology_url, i.category_id, c.name AS category_name, i.approved_at, i.published_at`;

export async function listIndicators(db: D1Database): Promise<IndicatorSummary[]> {
  const { results } = await db
    .prepare(
      `SELECT ${INDICATOR_COLUMNS},
              last.period AS last_period, last.value_original AS last_value, last.data_status AS last_status,
              last.captured_at AS last_captured_at,
              IFNULL(cnt.n, 0) AS observations
         FROM v_public_indicators i
         LEFT JOIN categories c ON c.id = i.category_id
         -- Recuento en una sola pasada (antes se recalculaba la vista completa para cada indicador).
         LEFT JOIN (SELECT indicator_id, COUNT(*) AS n FROM v_observations_current GROUP BY indicator_id) cnt ON cnt.indicator_id = i.id
         LEFT JOIN (
           SELECT * FROM (
             SELECT o.*, ROW_NUMBER() OVER (PARTITION BY o.indicator_id ORDER BY o.period_end DESC) AS k
               FROM v_observations_current o WHERE o.value_numeric IS NOT NULL
           ) WHERE k = 1
         ) last ON last.indicator_id = i.id
        ORDER BY c.position, i.name`,
    )
    .all<IndicatorSummary>();
  return results;
}

export async function getIndicator(db: D1Database, id: string): Promise<PublicIndicator | null> {
  return db
    .prepare(`SELECT ${INDICATOR_COLUMNS} FROM v_public_indicators i LEFT JOIN categories c ON c.id = i.category_id WHERE i.id = ?`)
    .bind(id)
    .first<PublicIndicator>();
}

export async function getSeries(db: D1Database, id: string): Promise<ObservationPoint[]> {
  const { results } = await db
    .prepare(
      `SELECT period, period_start, period_end, value_original, value_numeric, data_status, captured_at,
              revision_count, source_published_at
         FROM v_observations_current WHERE indicator_id = ? ORDER BY period_start`,
    )
    .bind(id)
    .all<ObservationPoint>();
  return results;
}

/** Indicadores relacionados publicados (en ambos sentidos de la relación). */
export async function getRelations(db: D1Database, id: string): Promise<Relation[]> {
  const { results } = await db
    .prepare(
      `SELECT o.id AS other_id, o.name AS other_name, o.organism AS other_organism, r.relation, r.methodological_note
         FROM indicator_relations r
         JOIN v_public_indicators o ON o.id = CASE WHEN r.indicator_a = ?1 THEN r.indicator_b ELSE r.indicator_a END
        WHERE r.indicator_a = ?1 OR r.indicator_b = ?1`,
    )
    .bind(id)
    .all<Relation>();
  return results;
}

/** Fecha de inicio de la legislatura auditada, SOLO si está verificada con fuente oficial. */
export async function getVerifiedLegislatureStart(db: D1Database): Promise<{ id: string; start_date: string; source_url: string } | null> {
  return db
    .prepare(
      `SELECT l.id, l.start_date, l.source_url
         FROM settings s JOIN legislatures l ON l.id = s.value
        WHERE s.key = 'legislatura_referencia' AND l.verification_status = 'verificado' AND l.start_date IS NOT NULL`,
    )
    .first();
}

/** Convierte la serie guardada en puntos de gráfica (fecha central del periodo; provisional marcado). */
export function toChartPoints(rows: ObservationPoint[], cutoff: string | null = null): ChartPoint[] {
  return rows
    .filter((r) => !cutoff || r.period_end > cutoff)
    .map((r) => ({
      date: midDate(r.period_start, r.period_end),
      period: r.period,
      value: r.value_numeric,
      provisional: isProvisional(r.data_status),
      periodStart: r.period_start,
      periodEnd: r.period_end,
    }));
}
