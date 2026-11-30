export * from './types.ts';
export { USER_AGENT, fetchText, sha256Hex } from './http.ts';
export * from './period.ts';
export * from './ine.ts';
export * from './eurostat.ts';
export * from './boe.ts';
export * from './catalog.ts';

import type { CatalogEntry } from './catalog.ts';
import type { SeriesResult } from './types.ts';
import { fetchIneSeries } from './ine.ts';
import { eurostatSeriesCode, fetchEurostatSeries } from './eurostat.ts';

/** Rango a descargar: los últimos N periodos, o todo desde una fecha (AAAA-MM-DD). */
export type FetchRange = number | { from: string };

/** Formato de "desde" que entiende Eurostat según la periodicidad. */
function eurostatSince(from: string, periodicity: CatalogEntry['periodicity']): string {
  const [y, m] = from.split('-').map(Number) as [number, number];
  return periodicity === 'trimestral' ? `${y}-Q${Math.ceil(m / 3)}` : `${y}-${String(m).padStart(2, '0')}`;
}

/** Descarga una entrada del catálogo con el conector que le corresponde. */
export function fetchCatalogEntry(entry: CatalogEntry, range: FetchRange, fetchImpl?: typeof fetch): Promise<SeriesResult> {
  const extra = fetchImpl ? { fetchImpl } : {};
  if ('code' in entry.source) {
    return fetchIneSeries(entry.source.code, typeof range === 'number' ? { last: range, ...extra } : { from: range.from, ...extra });
  }
  return fetchEurostatSeries(
    entry.source.dataset,
    entry.source.filters,
    typeof range === 'number' ? { lastPeriods: range, ...extra } : { since: eurostatSince(range.from, entry.periodicity), ...extra },
  );
}

/** Código de serie que se guarda en la base de datos para una entrada del catálogo. */
export function catalogSeriesCode(entry: CatalogEntry): string {
  return 'code' in entry.source ? entry.source.code : eurostatSeriesCode(entry.source.dataset, entry.source.filters);
}
