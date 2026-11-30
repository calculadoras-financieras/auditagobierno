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
import { fetchEurostatSeries } from './eurostat.ts';

/** Descarga los últimos `last` periodos de una entrada del catálogo con el conector que le corresponde. */
export function fetchCatalogEntry(entry: CatalogEntry, last: number, fetchImpl?: typeof fetch): Promise<SeriesResult> {
  const extra = fetchImpl ? { fetchImpl } : {};
  if ('code' in entry.source) return fetchIneSeries(entry.source.code, { last, ...extra });
  return fetchEurostatSeries(entry.source.dataset, entry.source.filters, { lastPeriods: last, ...extra });
}
