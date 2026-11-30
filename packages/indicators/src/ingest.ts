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
  await db.exec(statements);
  return report;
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
export async function ingestApproved(
  db: Db,
  opts: { catalog?: CatalogEntry[]; only?: string[]; recent?: number; fetchImpl?: typeof fetch; newId?: () => string; pauseMs?: number } = {},
): Promise<IngestResult[]> {
  const catalog = opts.catalog ?? CATALOG;
  const newId = opts.newId ?? (() => crypto.randomUUID());
  const approved = new Set(
    (await db.query<{ id: string }>('SELECT id FROM indicators WHERE approved_at IS NOT NULL AND active = 1')).map((r) => r.id),
  );
  const results: IngestResult[] = [];

  for (const entry of catalog) {
    if (opts.only && !opts.only.includes(entry.id)) continue;
    if (!approved.has(entry.id)) {
      results.push({ indicatorId: entry.id, status: 'omitido', newPeriods: 0, revisions: 0, unchanged: 0, message: 'ficha sin aprobar' });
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
