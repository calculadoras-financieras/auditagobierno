// Conector de Eurostat (API de difusión, formato JSON-stat 2.0).
// Documentación: https://wikis.ec.europa.eu/display/EUROSTATHELP/API+Statistics+-+data+query
// Se exige que la consulta identifique UNA sola serie (todas las dimensiones salvo el tiempo con un único valor).
import { z } from 'zod';
import { fetchText } from './http.ts';
import { fromEurostat } from './period.ts';
import { ConnectorError, type DataStatus, type NormalizedObservation, type SeriesResult } from './types.ts';

const BASE = 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data';

const CategorySchema = z.object({
  index: z.union([z.record(z.string(), z.number()), z.array(z.string())]),
  label: z.record(z.string(), z.string()).optional(),
});

const JsonStatSchema = z.object({
  label: z.string(),
  updated: z.string().optional(),
  id: z.array(z.string()),
  size: z.array(z.number().int()),
  value: z.union([z.record(z.string(), z.number().nullable()), z.array(z.number().nullable())]),
  status: z.union([z.record(z.string(), z.string()), z.array(z.string().nullable())]).optional(),
  dimension: z.record(z.string(), z.object({ label: z.string().optional(), category: CategorySchema })),
});

/** Marcas de Eurostat que determinan el estado. El resto se conserva en sourceFlags sin interpretarlo. */
function statusFromFlag(flag: string | undefined): DataStatus {
  if (!flag) return 'desconocido';
  if (flag.includes('c')) return 'confidencial';
  if (flag.includes('p')) return 'provisional';
  if (flag.includes('e') || flag.includes('s')) return 'estimado';
  return 'desconocido';
}

/** Código estable para guardar: dataset + filtros ordenados (p. ej. "une_rt_m?age=TOTAL&geo=ES&…"). */
export function eurostatSeriesCode(dataset: string, filters: Record<string, string>): string {
  const q = Object.entries(filters).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join('&');
  return `${dataset}?${q}`;
}

export function eurostatUrl(dataset: string, filters: Record<string, string>, opts: { lastPeriods?: number; since?: string } = {}): string {
  if (!/^[a-z0-9_]+$/i.test(dataset)) throw new Error(`Dataset de Eurostat no válido: ${dataset}`);
  const q = new URLSearchParams(filters);
  if (opts.lastPeriods) q.set('lastTimePeriod', String(opts.lastPeriods));
  if (opts.since) q.set('sinceTimePeriod', opts.since);
  return `${BASE}/${dataset}?${q}`;
}

export const eurostatPage = (dataset: string) => `https://ec.europa.eu/eurostat/databrowser/view/${dataset}/default/table`;

export function parseEurostat(json: unknown, code: string, meta: Pick<SeriesResult, 'sourceUrl' | 'fetchedAt' | 'payloadSha256'>): SeriesResult {
  const parsed = JsonStatSchema.safeParse(json);
  if (!parsed.success) {
    throw new ConnectorError(`Respuesta de Eurostat con formato inesperado: ${parsed.error.issues[0]?.message}`, 'eurostat', meta.sourceUrl);
  }
  const d = parsed.data;
  const timePos = d.id.indexOf('time');
  if (timePos === -1) throw new ConnectorError('La respuesta de Eurostat no tiene dimensión temporal', 'eurostat', meta.sourceUrl);
  d.id.forEach((dim, i) => {
    if (i !== timePos && d.size[i] !== 1) {
      throw new ConnectorError(`La consulta devuelve varias series (dimensión "${dim}" con ${d.size[i]} valores); fíjela en los filtros`, 'eurostat', meta.sourceUrl);
    }
  });

  const timeIndex = d.dimension['time']!.category.index;
  const periods: string[] = Array.isArray(timeIndex)
    ? timeIndex
    : Object.entries(timeIndex).sort(([, a], [, b]) => a - b).map(([k]) => k);

  const unitDim = d.dimension['unit'];
  const unitCode = unitDim ? Object.keys(Array.isArray(unitDim.category.index) ? {} : unitDim.category.index)[0] : undefined;
  const unit = (unitCode && unitDim?.category.label?.[unitCode]) || unitCode || 'sin unidad';

  const valueAt = (i: number) => (Array.isArray(d.value) ? d.value[i] : d.value[String(i)]);
  const flagAt = (i: number) => (Array.isArray(d.status) ? d.status[i] ?? undefined : d.status?.[String(i)]);

  // Con una sola serie, la posición plana coincide con la posición temporal.
  const observations: NormalizedObservation[] = [];
  periods.forEach((p, i) => {
    const v = valueAt(i);
    const flag = flagAt(i);
    if (v === undefined || v === null) return; // sin dato publicado para ese periodo: no se inventa
    observations.push({
      ...fromEurostat(p),
      valueOriginal: String(v),
      valueNumeric: flag?.includes('c') ? null : v,
      unit,
      dataStatus: statusFromFlag(flag),
      sourceFlags: flag ? [flag] : [],
      sourceSeriesCode: code,
    });
  });

  return {
    connector: 'eurostat',
    sourceSeriesCode: code,
    seriesName: d.label,
    unit,
    sourceUpdatedAt: d.updated ?? null,
    observations,
    ...meta,
  };
}

export async function fetchEurostatSeries(
  dataset: string,
  filters: Record<string, string>,
  opts: { lastPeriods?: number; since?: string; fetchImpl?: typeof fetch } = {},
): Promise<SeriesResult> {
  const url = eurostatUrl(dataset, filters, opts);
  const res = await fetchText('eurostat', url, opts.fetchImpl ? { fetchImpl: opts.fetchImpl } : {});
  if (res.status === 404) throw new ConnectorError(`Dataset o serie de Eurostat no disponible: ${dataset}`, 'eurostat', url, 404);
  let json: unknown;
  try {
    json = JSON.parse(res.text);
  } catch {
    throw new ConnectorError('Eurostat no devolvió JSON', 'eurostat', url, res.status);
  }
  return parseEurostat(json, eurostatSeriesCode(dataset, filters), { sourceUrl: url, fetchedAt: res.fetchedAt, payloadSha256: res.sha256 });
}
