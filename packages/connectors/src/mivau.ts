// Conector del Ministerio de Vivienda y Agenda Urbana (boletín estadístico, ficheros .xls).
// La web www.mivau.gob.es rechaza a los clientes automáticos identificados (no se elude); los ficheros del boletín se
// sirven desde cdn.transportes.gob.es y el robots.txt del boletín no prohíbe nada (comprobado el 01-12-2026, SOURCES.md).
// Cada tabla mensual tiene una fila «TOTAL NACIONAL» con un valor por mes desde enero de 2008.
import { fetchBytes, type FetchOptions } from './http.ts';
import { monthly } from './period.ts';
import { ConnectorError, type DataStatus, type NormalizedObservation, type SeriesResult } from './types.ts';
import { readFirstSheet, type CellValue } from './xls.ts';

export const MIVAU_BASE = 'https://cdn.transportes.gob.es/estadistica/BoletinOnline2/';

/** Tablas conocidas: el título debe coincidir para aceptar el fichero (si el Ministerio cambia la tabla, se detecta). */
export const MIVAU_TABLES: Record<string, { title: RegExp; status: DataStatus; label: string }> = {
  '32101000': { title: /viviendas libres terminadas.*series mensuales/i, status: 'estimado', label: 'Viviendas libres terminadas (estimación)' },
  '32100500': { title: /viviendas libres iniciadas.*series mensuales/i, status: 'estimado', label: 'Viviendas libres iniciadas (estimación)' },
  '31205000': { title: /calificaciones definitivas.*planes estatales y auton/i, status: 'desconocido', label: 'Viviendas protegidas: calificaciones definitivas' },
};

// El Ministerio escribe los meses de varias formas («Ago.», «Agos.», «Abr», «Jul. »): se usan las tres primeras letras.
const MONTHS: Record<string, number> = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, oct: 10, nov: 11, dic: 12 };
const monthOf = (s: string): number | undefined => (/^[a-z]{3}[a-z]*\.?$/i.test(s) ? MONTHS[s.slice(0, 3).toLowerCase()] : undefined);

export interface MivauTable {
  code: string;
  title: string;
  points: { year: number; month: number; value: number }[];
}

/** Extrae la serie mensual «TOTAL NACIONAL» de una tabla del boletín. Lanza un error si la estructura no es la esperada. */
export function parseMivauTable(code: string, cells: Map<string, CellValue>): MivauTable {
  const spec = MIVAU_TABLES[code];
  if (!spec) throw new Error(`Tabla del Ministerio de Vivienda no catalogada: ${code}`);
  const keys = [...cells.keys()].map((k) => k.split(',').map(Number) as [number, number]);
  const rows = Math.max(...keys.map((k) => k[0])) + 1;
  const cols = Math.max(...keys.map((k) => k[1])) + 1;
  const text = (r: number, c: number) => String(cells.get(`${r},${c}`) ?? '').trim();

  const title = Array.from({ length: Math.min(rows, 15) }, (_, r) => Array.from({ length: 4 }, (__, c) => text(r, c)).join(' '))
    .join(' ')
    .replace(/\s+/g, ' ');
  if (!spec.title.test(title)) throw new Error(`La tabla ${code} ya no tiene el título esperado: «${title.slice(0, 160)}»`);

  const isYear = (s: string) => /^\d{4} por meses$/.test(s);
  let yearRow = -1;
  for (let r = 0; r < Math.min(rows, 30) && yearRow < 0; r++) {
    for (let c = 0; c < cols; c++) if (isYear(text(r, c))) { yearRow = r; break; }
  }
  if (yearRow < 0) throw new Error(`Tabla ${code}: no se encuentra la fila de años`);
  const monthRow = yearRow + 1;
  let totalRow = -1;
  for (let r = monthRow + 1; r < rows && totalRow < 0; r++) {
    for (let c = 0; c < 3; c++) if (text(r, c).toUpperCase() === 'TOTAL NACIONAL') { totalRow = r; break; }
  }
  if (totalRow < 0) throw new Error(`Tabla ${code}: no se encuentra la fila «TOTAL NACIONAL»`);

  const points: MivauTable['points'] = [];
  let year: number | null = null;
  for (let c = 0; c < cols; c++) {
    const y = /^(\d{4}) por meses$/.exec(text(yearRow, c));
    if (y) year = Number(y[1]);
    const month = monthOf(text(monthRow, c));
    if (!month) continue;
    if (year === null) throw new Error(`Tabla ${code}: mes sin año en la columna ${c}`);
    const v = cells.get(`${totalRow},${c}`);
    if (typeof v === 'number' && Number.isFinite(v)) points.push({ year, month, value: v });
  }
  if (points.length === 0) throw new Error(`Tabla ${code}: sin datos`);
  // Los meses deben ser consecutivos y sin repetir: si no, la estructura no es la que se espera.
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    if (b.year * 12 + b.month !== a.year * 12 + a.month + 1) throw new Error(`Tabla ${code}: meses no consecutivos (${a.year}-${a.month} → ${b.year}-${b.month})`);
  }
  return { code, title, points };
}

export interface FetchedMivauTable {
  table: MivauTable;
  url: string;
  sha256: string;
  fetchedAt: string;
}

export async function fetchMivauTable(code: string, opts: FetchOptions = {}): Promise<FetchedMivauTable> {
  const url = `${MIVAU_BASE}${code}.xls`;
  const res = await fetchBytes('mivau', url, opts);
  try {
    return { table: parseMivauTable(code, readFirstSheet(res.bytes).cells), url, sha256: res.sha256, fetchedAt: res.fetchedAt };
  } catch (e) {
    throw new ConnectorError(`Ministerio de Vivienda: ${(e as Error).message}`, 'mivau', url);
  }
}

/**
 * Serie como SUMA de tablas del mismo organismo y unidad (libres terminadas + protegidas con calificación definitiva =
 * viviendas terminadas, la misma suma que publica el Ministerio). Solo hay dato en los meses en que existen TODAS las
 * tablas; el estado es «estimado» si alguna parte es una estimación. El valor original conserva cada sumando.
 */
export function combineMivau(parts: FetchedMivauTable[], from?: string): SeriesResult {
  if (parts.length === 0) throw new Error('combineMivau: sin tablas');
  const key = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`;
  const maps = parts.map((p) => new Map(p.table.points.map((x) => [key(x.year, x.month), x.value])));
  const months = [...maps[0]!.keys()].filter((k) => maps.every((m) => m.has(k)) && (!from || `${k}-01` >= from)).sort();
  const statuses = parts.map((p) => MIVAU_TABLES[p.table.code]!.status);
  const dataStatus: DataStatus = statuses.includes('estimado') ? 'estimado' : statuses.every((s) => s === 'definitivo') ? 'definitivo' : 'desconocido';
  const code = parts.map((p) => p.table.code).join('+');
  const observations: NormalizedObservation[] = months.map((k) => {
    const [y, m] = k.split('-').map(Number) as [number, number];
    const values = maps.map((mp) => mp.get(k)!);
    return {
      ...monthly(y, m),
      valueOriginal: values.map(String).join(' + '),
      valueNumeric: values.reduce((s, v) => s + v, 0),
      unit: 'viviendas',
      dataStatus,
      sourceFlags: [],
      sourceSeriesCode: code,
    };
  });
  return {
    connector: 'mivau',
    sourceSeriesCode: code,
    sourceUrl: parts.map((p) => p.url).join(' | '),
    seriesName: parts.map((p) => MIVAU_TABLES[p.table.code]!.label).join(' + '),
    unit: 'viviendas',
    sourceUpdatedAt: null,
    fetchedAt: parts[0]!.fetchedAt,
    payloadSha256: parts.map((p) => p.sha256).join('+'),
    observations,
  };
}

export async function fetchMivauSeries(codes: string[], opts: FetchOptions & { from?: string } = {}): Promise<SeriesResult> {
  const parts = await Promise.all(codes.map((c) => fetchMivauTable(c, opts)));
  return combineMivau(parts, opts.from);
}
