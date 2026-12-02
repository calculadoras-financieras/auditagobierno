// Motor de indicadores: sincroniza fichas y captura observaciones de los indicadores APROBADOS.
import { CATALOG, fetchCatalogEntry, type CatalogEntry } from '@ag/connectors';
import type { Db } from './db.ts';
import { planIngest, type CurrentObservation } from './plan.ts';
import { sqlValue } from './sql.ts';
import {
  fichaColumns, finishFetchRunSql, insertIndicatorSql, insertObservationSql, startFetchRunSql, updateIndicatorSql, upsertRelationSql,
  type FichaColumns,
} from './statements.ts';

export interface SyncReport {
  created: string[];
  updated: string[];
  approvalRevoked: string[]; // fichas aprobadas cuyo contenido cambió
  unchanged: string[];
}

type IndicatorRow = FichaColumns & { id: string; approved_at: string | null };

/** Crea o actualiza las fichas en la base de datos a partir del catálogo. Nunca aprueba nada. */
export async function syncFichas(db: Db, catalog: CatalogEntry[] = CATALOG): Promise<SyncReport> {
  const existing = new Map(
    (await db.query<IndicatorRow>('SELECT * FROM indicators')).map((r) => [r.id, r]),
  );
  const report: SyncReport = { created: [], updated: [], approvalRevoked: [], unchanged: [] };
  const statements: string[] = [];
  for (const e of catalog) {
    const row = existing.get(e.id);
    if (!row) {
      statements.push(insertIndicatorSql(e));
      report.created.push(e.id);
      continue;
    }
    const want = fichaColumns(e);
    const changed = (Object.keys(want) as (keyof FichaColumns)[]).some((k) => (row[k] ?? null) !== (want[k] ?? null));
    if (!changed) {
      report.unchanged.push(e.id);
      continue;
    }
    const wasApproved = row.approved_at !== null;
    statements.push(updateIndicatorSql(e, wasApproved));
    (wasApproved ? report.approvalRevoked : report.updated).push(e.id);
  }
  // Comparaciones entre organismos (solo si ambos indicadores están en el catálogo sincronizado).
  const ids = new Set(catalog.map((c) => c.id));
  for (const e of catalog) {
    if (e.comparesWith && ids.has(e.comparesWith.id)) {
      statements.push(upsertRelationSql(e.id, e.comparesWith.id, e.comparesWith.note, e.methodologyUrl));
    }
  }
  // Control de actualización propio de cada indicador (configuración: se sobrescribe desde el catálogo).
  for (const e of catalog) statements.push(upsertRefreshSql(e));
  await db.exec(statements);
  return report;
}

/** Guarda el control de actualización del indicador (ritmo de comprobación, calendario, antigüedad máxima, tarea). */
export function upsertRefreshSql(e: CatalogEntry): string {
  const r = e.refresh;
  return `INSERT INTO indicator_refresh (indicator_id, check_every, calendar, max_age_days, owner_task) VALUES (${[e.id, r.check, r.calendar, r.maxAgeDays, r.ownerTask ?? null].map(sqlValue).join(', ')}) ON CONFLICT(indicator_id) DO UPDATE SET check_every = excluded.check_every, calendar = excluded.calendar, max_age_days = excluded.max_age_days, owner_task = excluded.owner_task, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE indicator_refresh.check_every IS NOT excluded.check_every OR indicator_refresh.calendar IS NOT excluded.calendar OR indicator_refresh.max_age_days IS NOT excluded.max_age_days OR indicator_refresh.owner_task IS NOT excluded.owner_task;`;
}

export interface IngestResult {
  indicatorId: string;
  status: 'ok' | 'error' | 'omitido';
  newPeriods: number;
  revisions: number;
  unchanged: number;
  message?: string;
}

/**
 * Captura observaciones de los indicadores aprobados y activos.
 * La primera vez descarga el histórico desde `historyFrom`; después, los últimos `recent` periodos
 * (suficientes para detectar revisiones del organismo).
 */
/**
 * Horas mínimas entre consultas según el ritmo de comprobación PROPIO de cada indicador (catálogo, campo refresh.check),
 * fijado según el calendario de publicación de su organismo. Un poco menos que el periodo exacto para que la ejecución
 * diaria, que no empieza siempre a la misma hora, no se salte un día.
 */
export const MIN_HOURS_BETWEEN_FETCHES: Record<CatalogEntry['refresh']['check'], number> = { diaria: 20, semanal: 156, quincenal: 332, mensual: 692 };

export async function ingestApproved(
  db: Db,
  opts: {
    catalog?: CatalogEntry[]; only?: string[]; recent?: number; fetchImpl?: typeof fetch; newId?: () => string; pauseMs?: number;
    /** Si es true (ejecución programada), se respeta la frecuencia mínima entre consultas. */
    respectFrequency?: boolean; now?: Date;
  } = {},
): Promise<IngestResult[]> {
  const catalog = opts.catalog ?? CATALOG;
  const newId = opts.newId ?? (() => crypto.randomUUID());
  const approved = new Set(
    (await db.query<{ id: string }>('SELECT id FROM indicators WHERE approved_at IS NOT NULL AND active = 1')).map((r) => r.id),
  );
  const results: IngestResult[] = [];
  const lastOk = new Map(
    (await db.query<{ job: string; last: string }>(`SELECT job, MAX(finished_at) AS last FROM fetch_runs WHERE status = 'ok' AND job LIKE 'indicator:%' GROUP BY job`))
      .map((r) => [r.job.slice('indicator:'.length), r.last]),
  );
  const now = (opts.now ?? new Date()).getTime();

  for (const entry of catalog) {
    if (opts.only && !opts.only.includes(entry.id)) continue;
    if (!approved.has(entry.id)) {
      results.push({ indicatorId: entry.id, status: 'omitido', newPeriods: 0, revisions: 0, unchanged: 0, message: 'ficha sin aprobar' });
      continue;
    }
    const last = lastOk.get(entry.id);
    const minHours = MIN_HOURS_BETWEEN_FETCHES[entry.refresh.check];
    if (opts.respectFrequency && last && now - Date.parse(last) < minHours * 3_600_000) {
      results.push({ indicatorId: entry.id, status: 'omitido', newPeriods: 0, revisions: 0, unchanged: 0, message: `comprobado hace menos de ${minHours} h (ritmo ${entry.refresh.check})` });
      continue;
    }
    const runId = newId();
    await db.exec([startFetchRunSql(runId, `indicator:${entry.id}`)]);
    try {
      const current = await db.query<CurrentObservation>(
        `SELECT id, period, value_original, data_status, source_series_code FROM v_observations_current WHERE indicator_id = ${sqlValue(entry.id)}`,
      );
      const range = current.length === 0 ? { from: entry.historyFrom } : (opts.recent ?? 8);
      const series = await fetchCatalogEntry(entry, range, opts.fetchImpl);
      const plan = planIngest(entry.id, series, current, runId, newId);
      await db.exec([
        ...plan.inserts.map(insertObservationSql),
        finishFetchRunSql(runId, 'ok', series.observations.length, plan.inserts.length, null),
      ]);
      results.push({ indicatorId: entry.id, status: 'ok', newPeriods: plan.newPeriods, revisions: plan.revisions, unchanged: plan.unchanged });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await db.exec([finishFetchRunSql(runId, 'error', 0, 0, message.slice(0, 1000))]).catch(() => {});
      results.push({ indicatorId: entry.id, status: 'error', newPeriods: 0, revisions: 0, unchanged: 0, message });
    }
    if (opts.pauseMs) await new Promise((r) => setTimeout(r, opts.pauseMs));
  }
  return results;
}
