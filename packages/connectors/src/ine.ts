// Conector del INE (API Tempus3 JSON). Documentación: https://www.ine.es/dyngs/DataLab/es/manual.html?cid=45
// Se usa el formato "amigable con metadatos" (tip=AM): periodos como M10 / T3 y tipo de dato en texto.
import { z } from 'zod';
import { fetchText } from './http.ts';
import { fromIne } from './period.ts';
import { ConnectorError, type DataStatus, type NormalizedObservation, type SeriesResult } from './types.ts';

const BASE = 'https://servicios.ine.es/wstempus/js/ES';

const IneSeriesSchema = z.object({
  COD: z.string(),
  Nombre: z.string(),
  T3_Unidad: z.string().optional(),
  Data: z.array(
    z.object({
      Fecha: z.union([z.string(), z.number()]).optional(),
      T3_TipoDato: z.string().optional(),
      T3_Periodo: z.string(),
      Anyo: z.number().int(),
      Valor: z.number().nullable(),
      Secreto: z.boolean().optional(),
    }),
  ),
});

/** Equivalencias de "T3_TipoDato" del INE. Lo desconocido se marca como tal, no se interpreta. */
function mapTipoDato(tipo: string | undefined): DataStatus {
  switch ((tipo ?? '').trim().toLowerCase()) {
    case 'definitivo': return 'definitivo';
    case 'provisional': return 'provisional';
    case 'avance': return 'avance';
    case 'estimado':
    case 'estimación': return 'estimado';
    default: return 'desconocido';
  }
}

export function ineSeriesUrl(code: string, opts: { last?: number; from?: string; to?: string } = {}): string {
  if (!/^[A-Z0-9]+$/.test(code)) throw new Error(`Código de serie del INE no válido: ${code}`);
  const q = new URLSearchParams({ tip: 'AM' });
  if (opts.last) q.set('nult', String(opts.last));
  if (opts.from) q.set('date', `${opts.from.replaceAll('-', '')}:${(opts.to ?? '').replaceAll('-', '')}`);
  return `${BASE}/DATOS_SERIE/${code}?${q}`;
}

/** Página pública de la serie en ine.es (para enlazar como fuente). */
export const ineSeriesPage = (code: string) => `https://www.ine.es/consul/serie.do?s=${encodeURIComponent(code)}`;

export function parseIneSeries(json: unknown, meta: Omit<SeriesResult, 'connector' | 'sourceSeriesCode' | 'seriesName' | 'unit' | 'sourceUpdatedAt' | 'observations'>): SeriesResult {
  const parsed = IneSeriesSchema.safeParse(json);
  if (!parsed.success) {
    throw new ConnectorError(`Respuesta del INE con formato inesperado: ${parsed.error.issues[0]?.message}`, 'ine', meta.sourceUrl);
  }
  const s = parsed.data;
  const unit = (s.T3_Unidad ?? '').trim() || 'sin unidad';
  const observations: NormalizedObservation[] = s.Data.map((d) => {
    const range = fromIne(d.Anyo, d.T3_Periodo);
    const secret = d.Secreto === true;
    return {
      ...range,
      valueOriginal: d.Valor === null ? '' : String(d.Valor),
      valueNumeric: secret ? null : d.Valor,
      unit,
      dataStatus: secret ? 'confidencial' : mapTipoDato(d.T3_TipoDato),
      sourceFlags: d.T3_TipoDato ? [d.T3_TipoDato] : [],
      sourceSeriesCode: s.COD,
    };
  });
  return {
    connector: 'ine',
    sourceSeriesCode: s.COD,
    seriesName: s.Nombre.trim(),
    unit,
    sourceUpdatedAt: null, // DATOS_SERIE no informa de la fecha de actualización
    observations,
    ...meta,
  };
}

export async function fetchIneSeries(code: string, opts: { last?: number; from?: string; to?: string; fetchImpl?: typeof fetch } = {}): Promise<SeriesResult> {
  const url = ineSeriesUrl(code, opts);
  const res = await fetchText('ine', url, opts.fetchImpl ? { fetchImpl: opts.fetchImpl } : {});
  if (res.status === 404) throw new ConnectorError(`Serie del INE no encontrada: ${code}`, 'ine', url, 404);
  let json: unknown;
  try {
    json = JSON.parse(res.text);
  } catch {
    throw new ConnectorError('El INE no devolvió JSON', 'ine', url, res.status);
  }
  return parseIneSeries(json, { sourceUrl: url, fetchedAt: res.fetchedAt, payloadSha256: res.sha256 });
}
