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
import { fetchMivauSeries } from './mivau.ts';
import { fetchSegSocialAfiliados } from './segsocial.ts';
import { fetchSepeParo, SEPE_CODE } from './sepe.ts';
import { fetchSanidadListas, sanidadCode } from './sanidad.ts';
import { fetchPensiones, pensionesCode } from './pensiones.ts';
import { fetchVisados, visadosCode } from './visados.ts';
import { fetchInteriorLlegadas, interiorCode } from './interior.ts';

/** Rango a descargar: los últimos N periodos, o todo desde una fecha (AAAA-MM-DD). */
export type FetchRange = number | { from: string };

/** Formato de "desde" que entiende Eurostat según la periodicidad. */
function eurostatSince(from: string, periodicity: CatalogEntry['periodicity']): string {
  const [y, m] = from.split('-').map(Number) as [number, number];
  if (periodicity === 'anual') return String(y);
  if (periodicity === 'semestral') return `${y}-S${m <= 6 ? 1 : 2}`;
  return periodicity === 'trimestral' ? `${y}-Q${Math.ceil(m / 3)}` : `${y}-${String(m).padStart(2, '0')}`;
}

/** Descarga una entrada del catálogo con el conector que le corresponde. */
export function fetchCatalogEntry(entry: CatalogEntry, range: FetchRange, fetchImpl?: typeof fetch): Promise<SeriesResult> {
  const extra = fetchImpl ? { fetchImpl } : {};
  if ('segsocial' in entry.source) {
    // Un único fichero con toda la serie desde 2012: se filtra desde la fecha pedida (o los últimos N meses, mínimo 24).
    const from = typeof range === 'number' ? undefined : range.from;
    return fetchSegSocialAfiliados(entry.source.segsocial, { ...extra, ...(from ? { from } : {}) }).then((s) =>
      typeof range === 'number' ? { ...s, observations: s.observations.slice(-Math.max(range, 24)) } : s,
    );
  }
  if ('sanidad' in entry.source) {
    // Cifras extraídas de los informes PDF del Ministerio y guardadas en data/series/ (ver sanidad.ts).
    return fetchSanidadListas(entry.source.sanidad, typeof range === 'number' ? {} : { from: range.from });
  }
  if ('interior' in entry.source) {
    // Cifras extraídas de los informes PDF del Ministerio del Interior y guardadas en data/series/ (ver interior.ts).
    return fetchInteriorLlegadas(entry.source.interior, typeof range === 'number' ? {} : { from: range.from });
  }
  if ('visados' in entry.source) {
    // Tabla completa (desde 1991) en un solo fichero: se filtra desde la fecha pedida (o los últimos N meses, mínimo 24).
    const from = typeof range === 'number' ? undefined : range.from;
    return fetchVisados(entry.source.visados, { ...extra, ...(from ? { from } : {}) }).then((s) =>
      typeof range === 'number' ? { ...s, observations: s.observations.slice(-Math.max(range, 24)) } : s,
    );
  }
  if ('pensiones' in entry.source) {
    // Histórico guardado en data/series/ + el Excel del último mes publicado (ver pensiones.ts).
    return fetchPensiones(entry.source.pensiones, { ...extra, ...(typeof range === 'number' ? {} : { from: range.from }) });
  }
  if ('sepe' in entry.source) {
    // Un fichero por año: con «últimos N periodos» se descargan el año anterior y el actual.
    const from = typeof range === 'number' ? `${new Date().getUTCFullYear() - 1}-01-01` : range.from;
    return fetchSepeParo({ ...extra, from });
  }
  if ('tables' in entry.source) {
    // El boletín del Ministerio solo ofrece la tabla completa: se descarga entera y se filtra desde la fecha pedida.
    // Con «últimos N periodos» se devuelven los últimos 24 meses (suficiente para detectar revisiones).
    const from = typeof range === 'number' ? undefined : range.from;
    return fetchMivauSeries(entry.source.tables, { ...extra, ...(from ? { from } : {}) }).then((s) =>
      typeof range === 'number' ? { ...s, observations: s.observations.slice(-Math.max(range, 24)) } : s,
    );
  }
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
  if ('segsocial' in entry.source) return `segsocial:afiliados-medios:${entry.source.segsocial}`;
  if ('sepe' in entry.source) return SEPE_CODE;
  if ('sanidad' in entry.source) return sanidadCode(entry.source.sanidad);
  if ('pensiones' in entry.source) return pensionesCode(entry.source.pensiones);
  if ('visados' in entry.source) return visadosCode(entry.source.visados);
  if ('interior' in entry.source) return interiorCode(entry.source.interior);
  if ('tables' in entry.source) return entry.source.tables.join('+');
  return 'code' in entry.source ? entry.source.code : eurostatSeriesCode(entry.source.dataset, entry.source.filters);
}
export * from './xls.ts';
export * from './mivau.ts';
export * from './segsocial.ts';
export * from './sepe.ts';
export * from './sanidad.ts';
export * from './xlsx.ts';
export * from './pensiones.ts';
export * from './visados.ts';
export * from './interior.ts';
export * from './moncloa.ts';
export * from './news.ts';
