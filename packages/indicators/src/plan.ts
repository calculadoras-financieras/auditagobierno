// Planificador de captura: decide qué observaciones hay que insertar, sin tocar la base de datos.
// Reglas (docs/03-modelo-datos.md §5):
//   · periodo nuevo                        → observación nueva
//   · mismo valor, estado y código de serie → no se hace nada (idempotente)
//   · cambia valor, estado o código         → observación NUEVA con revision_of = la vigente (nunca se modifica la anterior)
import type { NormalizedObservation, SeriesResult } from '@ag/connectors';

export interface CurrentObservation {
  id: string;
  period: string;
  value_original: string;
  data_status: string;
  source_series_code: string;
}

export interface ObservationRow {
  id: string;
  indicator_id: string;
  period: string;
  period_start: string;
  period_end: string;
  value_original: string;
  value_numeric: number | null;
  unit: string;
  data_status: string;
  source_series_code: string;
  source_published_at: string | null;
  revision_of: string | null;
  fetch_run_id: string;
  payload_sha256: string;
}

export interface IngestPlan {
  inserts: ObservationRow[];
  newPeriods: number;
  revisions: number;
  unchanged: number;
}

const sameObservation = (cur: CurrentObservation, o: NormalizedObservation) =>
  cur.value_original === o.valueOriginal && cur.data_status === o.dataStatus && cur.source_series_code === o.sourceSeriesCode;

export function planIngest(
  indicatorId: string,
  series: SeriesResult,
  current: CurrentObservation[],
  fetchRunId: string,
  newId: () => string = () => crypto.randomUUID(),
): IngestPlan {
  const byPeriod = new Map(current.map((c) => [c.period, c]));
  const seen = new Set<string>();
  const plan: IngestPlan = { inserts: [], newPeriods: 0, revisions: 0, unchanged: 0 };

  for (const o of series.observations) {
    if (seen.has(o.period)) throw new Error(`Periodo repetido en la respuesta del organismo: ${o.period}`);
    seen.add(o.period);
    const cur = byPeriod.get(o.period);
    if (cur && sameObservation(cur, o)) {
      plan.unchanged++;
      continue;
    }
    if (cur) plan.revisions++;
    else plan.newPeriods++;
    plan.inserts.push({
      id: newId(),
      indicator_id: indicatorId,
      period: o.period,
      period_start: o.periodStart,
      period_end: o.periodEnd,
      value_original: o.valueOriginal,
      value_numeric: o.valueNumeric,
      unit: o.unit,
      data_status: o.dataStatus,
      source_series_code: o.sourceSeriesCode,
      source_published_at: series.sourceUpdatedAt,
      revision_of: cur?.id ?? null,
      fetch_run_id: fetchRunId,
      payload_sha256: series.payloadSha256,
    });
  }
  return plan;
}
