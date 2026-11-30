// Sentencias SQL del motor de indicadores.
import { catalogSeriesCode, type CatalogEntry } from '@ag/connectors';
import { insertSql, sqlValue } from './sql.ts';
import type { ObservationRow } from './plan.ts';

/** Columnas de la ficha que proceden del catálogo. */
export function fichaColumns(e: CatalogEntry) {
  return {
    name: e.name,
    definition: e.definition,
    organism: e.organism,
    connector: e.connector,
    source_series_code: catalogSeriesCode(e),
    source_query: JSON.stringify(e.source),
    source_url: e.sourcePage,
    unit: e.unit,
    periodicity: e.periodicity,
    territorial_coverage: e.territorialCoverage,
    methodology_text: e.methodology,
    methodology_url: e.methodologyUrl,
    category_id: e.categoryId,
  };
}
export type FichaColumns = ReturnType<typeof fichaColumns>;

/** Ficha nueva: se crea SIN aprobar ni publicar. */
export function insertIndicatorSql(e: CatalogEntry): string {
  return insertSql('indicators', { id: e.id, ...fichaColumns(e) });
}

/**
 * Ficha existente que ha cambiado. Si estaba aprobada, el cambio anula aprobación y publicación
 * (lo exige también el disparador de la migración 0008).
 */
export function updateIndicatorSql(e: CatalogEntry, wasApproved: boolean): string {
  const cols = fichaColumns(e);
  const sets = Object.entries(cols).map(([k, v]) => `${k} = ${sqlValue(v)}`);
  if (wasApproved) sets.push('approved_by = NULL', 'approved_at = NULL', 'published_at = NULL');
  sets.push(`updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`);
  return `UPDATE indicators SET ${sets.join(', ')} WHERE id = ${sqlValue(e.id)};`;
}

export function insertObservationSql(r: ObservationRow): string {
  return insertSql('observations', { ...r });
}

export function startFetchRunSql(id: string, job: string): string {
  return insertSql('fetch_runs', { id, job, status: 'en_curso' });
}

export function finishFetchRunSql(id: string, status: 'ok' | 'parcial' | 'error', read: number, written: number, error: string | null): string {
  return `UPDATE fetch_runs SET status = ${sqlValue(status)}, finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), records_read = ${sqlValue(read)}, records_written = ${sqlValue(written)}, error = ${sqlValue(error)} WHERE id = ${sqlValue(id)};`;
}

/** Aprobación (y publicación) de una ficha por un editor, con su registro de auditoría. */
export function approveIndicatorSql(indicatorId: string, userId: string, publish: boolean, note: string): string[] {
  const now = `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`;
  return [
    `UPDATE indicators SET approved_by = ${sqlValue(userId)}, approved_at = ${now}${publish ? `, published_at = ${now}` : ''}, updated_at = ${now} WHERE id = ${sqlValue(indicatorId)} AND approved_at IS NULL;`,
    insertSql('audit_log', { actor: userId, action: publish ? 'aprobar_y_publicar' : 'aprobar', entity: 'indicators', entity_id: indicatorId, note }),
  ];
}

/** Relación "misma magnitud, otra fuente" entre dos indicadores (se crea o actualiza su nota). */
export function upsertRelationSql(a: string, b: string, note: string, sourceUrl: string | null): string {
  return `INSERT INTO indicator_relations (indicator_a, indicator_b, relation, methodological_note, source_url) VALUES (${sqlValue(a)}, ${sqlValue(b)}, 'misma_magnitud_otra_fuente', ${sqlValue(note)}, ${sqlValue(sourceUrl)}) ON CONFLICT (indicator_a, indicator_b, relation) DO UPDATE SET methodological_note = excluded.methodological_note, source_url = excluded.source_url;`;
}
