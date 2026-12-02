// Visados de dirección de obra de los Colegios de Arquitectos Técnicos (boletín estadístico del Ministerio, tabla 6:
// «Obra nueva, ampliación y/o reforma. N.º de viviendas y superficie media según tipo de obra y destino principal»).
// Fichero .xls del CDN del Ministerio (mismo servidor que el conector mivau; robots.txt no prohíbe nada, 02-12-2026).
// El fichero no trae los títulos de las columnas (la única imagen es el logotipo del Ministerio). Por eso el lector:
//  · solo acepta la tabla si el título coincide;
//  · comprueba en CADA mes las sumas que definen la estructura: col.3 = col.4 + col.8 + col.9 y col.4 = col.5 + col.6 + col.7;
//    si el Ministerio cambia la tabla, falla en vez de leer otra columna.
// Qué es cada columna se confirmó el 02-12-2026 con la misma tabla publicada con títulos por el Centro Regional de
// Estadística de Murcia y con las cifras de 2024 difundidas por el Ministerio (ver VISADOS_COLUMNS y la ficha del catálogo).
import { fetchBytes, type FetchOptions } from './http.ts';
import { monthly } from './period.ts';
import { ConnectorError, type NormalizedObservation, type SeriesResult } from './types.ts';
import { readFirstSheet, type CellValue } from './xls.ts';

export const VISADOS_URL = 'https://cdn.transportes.gob.es/estadistica/BoletinOnline/09010600.xls';
export const VISADOS_TITLE = /VISADOS DE DIRECCI.N DE OBRA\. OBRA NUEVA, AMPLIACI.N Y\/O REFORMA DE EDIFICIOS/i;
/**
 * Columnas de viviendas (índice de columna en la hoja), confirmadas el 02-12-2026: 3 = total; 4 = obra nueva
 * (= 5 unifamiliares + 6 en bloque + 7 en otros edificios); 8 = ampliación; 9 = a reformar y/o restaurar.
 */
export const VISADOS_COLUMNS = { total: 3, 'obra-nueva': 4 } as const;
export type VisadosSeries = keyof typeof VISADOS_COLUMNS;

const MONTHS: Record<string, number> = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, oct: 10, nov: 11, dic: 12 };

export interface VisadosRow { year: number; month: number; cols: number[] }

/** Lee las filas mensuales (TOTAL NACIONAL) y valida las sumas de cada mes. */
export function parseVisados(cells: Map<string, CellValue>): VisadosRow[] {
  const text = (r: number, c: number) => String(cells.get(`${r},${c}`) ?? '').trim();
  const keys = [...cells.keys()].map((k) => Number(k.split(',')[0]));
  const rows = Math.max(...keys) + 1;
  const head = Array.from({ length: Math.min(rows, 8) }, (_, r) => text(r, 0)).join(' ');
  if (!VISADOS_TITLE.test(head)) throw new Error(`La tabla de visados ya no tiene el título esperado: «${head.slice(0, 160)}»`);
  if (!/TOTAL NACIONAL/i.test(head)) throw new Error('La tabla de visados no es la de TOTAL NACIONAL');
  const out: VisadosRow[] = [];
  let year: number | null = null;
  for (let r = 0; r < rows; r++) {
    const y = text(r, 0);
    const m = MONTHS[text(r, 2).slice(0, 3).toLowerCase()];
    if (/^\d{4}$/.test(y)) year = Number(y);
    if (!m) continue; // filas de título y totales anuales (sin mes)
    if (year === null) throw new Error(`Fila ${r}: mes sin año`);
    const cols: number[] = [];
    for (let c = 3; c <= 9; c++) {
      const v = cells.get(`${r},${c}`);
      if (typeof v !== 'number' || !Number.isInteger(v) || v < 0) throw new Error(`Fila ${r}, columna ${c}: valor no válido «${String(v)}»`);
      cols[c] = v;
    }
    if (cols[3] !== cols[4]! + cols[8]! + cols[9]! || cols[4] !== cols[5]! + cols[6]! + cols[7]!) {
      throw new Error(`Fila ${r} (${year}-${m}): las sumas de la tabla no cuadran; la estructura ha cambiado`);
    }
    out.push({ year, month: m, cols });
  }
  if (out.length === 0) throw new Error('Tabla de visados sin datos mensuales');
  out.sort((a, b) => a.year * 12 + a.month - (b.year * 12 + b.month));
  for (let i = 1; i < out.length; i++) {
    const a = out[i - 1]!; const b = out[i]!;
    if (b.year * 12 + b.month !== a.year * 12 + a.month + 1) throw new Error(`Meses no consecutivos (${a.year}-${a.month} → ${b.year}-${b.month})`);
  }
  return out;
}

export const visadosCode = (series: VisadosSeries) => `mivau:visados:09010600:col${VISADOS_COLUMNS[series]}`;

export function visadosSeries(rows: VisadosRow[], series: VisadosSeries, meta: Pick<SeriesResult, 'sourceUrl' | 'fetchedAt' | 'payloadSha256'>, from?: string): SeriesResult {
  const col = VISADOS_COLUMNS[series];
  const code = visadosCode(series);
  const observations: NormalizedObservation[] = rows
    .map((r) => ({ ...monthly(r.year, r.month), valueOriginal: String(r.cols[col]), valueNumeric: r.cols[col]!, unit: 'viviendas', dataStatus: 'desconocido' as const, sourceFlags: [], sourceSeriesCode: code }))
    .filter((o) => !from || o.periodStart >= from);
  return {
    connector: 'mivau', sourceSeriesCode: code, sourceUrl: meta.sourceUrl, seriesName: series === 'obra-nueva' ? 'Visados de dirección de obra: viviendas de obra nueva' : 'Visados de dirección de obra: viviendas (total: obra nueva, ampliación y reforma)', unit: 'viviendas',
    sourceUpdatedAt: null, fetchedAt: meta.fetchedAt, payloadSha256: meta.payloadSha256, observations,
  };
}

export async function fetchVisados(series: VisadosSeries, opts: FetchOptions & { from?: string } = {}): Promise<SeriesResult> {
  const res = await fetchBytes('mivau', VISADOS_URL, { timeoutMs: 120_000, ...opts });
  try {
    return visadosSeries(parseVisados(readFirstSheet(res.bytes).cells), series, { sourceUrl: res.url, fetchedAt: res.fetchedAt, payloadSha256: res.sha256 }, opts.from);
  } catch (e) {
    throw new ConnectorError(`Visados: ${(e as Error).message}`, 'mivau', VISADOS_URL);
  }
}
