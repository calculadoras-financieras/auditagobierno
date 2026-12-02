// Pensión media contributiva de la Seguridad Social (estadística mensual de pensiones en vigor, INSS).
// La Seguridad Social publica cada mes una hoja Excel «REG<AAAAMM>.xlsx» (pensiones según régimen y clase) en
// https://www.seg-social.es (robots.txt no lo restringe; comprobado el 02-12-2026). No hay API ni datos abiertos:
//  1) el histórico se extrae una vez con `npm run pensiones-extract -w @ag/connectors` (descarga autorizada por el
//     propietario el 02-12-2026) y se guarda en data/series/segsocial-pensiones.json con el enlace y la huella
//     (sha256) de cada Excel;
//  2) este conector lee ese fichero y, además, consulta la página del mes en curso: si ya hay un Excel más reciente
//     que el último guardado, lo descarga y lo añade. Así se actualiza solo cada mes.
// No se calcula nada: se toma la fila «Total sistema» de la hoja «Régimen_clase» (número, importe y «P. media
// (€/mes)» que publica el organismo). Solo se comprueba que la media cuadra con importe ÷ número.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { fetchBytes, fetchText, type FetchOptions } from './http.ts';
import { monthly } from './period.ts';
import { ConnectorError, type NormalizedObservation, type SeriesResult } from './types.ts';
import { readXlsxSheet, splitRef, type XlsxSheet } from './xlsx.ts';

export type PensionesSeries = 'media-total' | 'media-jubilacion';
export const PENSIONES_FILE =
  // En la web (Cloudflare Workers) no hay import.meta.url ni ficheros: allí esta ruta no se usa y no debe romper la carga.
  typeof import.meta.url === 'string' && import.meta.url.startsWith('file:')
    ? resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data', 'series', 'segsocial-pensiones.json')
    : 'data/series/segsocial-pensiones.json';
export const PENSIONES_BASE = 'https://www.seg-social.es';
/** Página con las estadísticas del último mes publicado. */
export const PENSIONES_PAGE = `${PENSIONES_BASE}/wps/portal/wss/internet/EstadisticasPresupuestosEstudios/Estadisticas/EST23/EST24`;
/** Página del histórico (un apartado por año). */
export const PENSIONES_HISTORY_PAGE = `${PENSIONES_BASE}/wps/portal/wss/internet/EstadisticasPresupuestosEstudios/Estadisticas/EST23/2575`;
export const pensionesCode = (s: PensionesSeries) => `segsocial:pensiones:${s}`;

const MONTHS = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim().toUpperCase();

/** Número de columna (A = 1) a partir de sus letras. */
function colNum(col: string): number {
  let n = 0;
  for (const ch of col) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}
function colName(n: number): string {
  let s = '';
  for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

/** Cifras de un grupo de la tabla, tal como están escritas en el fichero. El importe solo aparece desde 2024. */
export interface PensionGroup { numero: string; importe: string | null; media: string }
export interface PensionesMonth { mes: string; total: PensionGroup; jubilacion: PensionGroup }

/**
 * Lee la tabla «según régimen y clase de pensión» (hoja «Régimen_clase» desde 2024, «REG2» antes). La Seguridad
 * Social ha usado tres disposiciones (2020, 2021-2023 y desde 2024), así que todo se localiza por su TEXTO:
 *  - el mes, en el título («Pensiones en vigor a 1 de noviembre de 2026» o «Datos a 1 de agosto de 2020»);
 *  - el grupo («Total pensiones» o «Total»; «Jubilación») y, en la fila de debajo, sus columnas «Número»,
 *    «Importe (€)» (si existe) y «P. media»;
 *  - la PRIMERA fila «Total sistema» por debajo de ese grupo.
 */
export function parsePensionesRegimen(sheet: Pick<XlsxSheet, 'cells' | 'raw'>): PensionesMonth {
  const text = new Map<string, string>();
  for (const [ref, v] of sheet.cells) if (typeof v === 'string') text.set(ref, norm(v));
  const all = [...text.entries()].map(([ref, t]) => ({ ref, ...splitRef(ref), t }));
  const at = (col: number, row: number) => text.get(`${colName(col)}${row}`) ?? '';

  // Mes: todos los títulos con fecha deben coincidir.
  const dates = new Set<string>();
  for (const c of all) {
    const m = /(?:EN VIGOR|DATOS) A 1 DE ([A-Z]+)(?: DE)? (\d{4})\b/.exec(c.t);
    if (!m) continue;
    const month = MONTHS.indexOf(m[1]!) + 1;
    if (month < 1) throw new Error(`Mes no reconocido en el título: ${m[1]}`);
    dates.add(monthly(Number(m[2]), month).period);
  }
  if (dates.size !== 1) throw new Error(dates.size ? `Títulos con fechas distintas: ${[...dates].join(', ')}` : 'No se encuentra el mes en el título');
  const mes = [...dates][0]!;

  const group = (labels: string[]): PensionGroup => {
    // Celda del grupo: su texto es una de las etiquetas y justo debajo pone «Número».
    const g = all.filter((c) => labels.includes(c.t) && at(colNum(c.col), c.row + 1) === 'NUMERO').sort((a, b) => a.row - b.row)[0];
    if (!g) throw new Error(`No está el grupo «${labels.join('» / «')}»`);
    const from = colNum(g.col);
    const next = all.filter((c) => c.row === g.row && colNum(c.col) > from).map((c) => colNum(c.col)).sort((a, b) => a - b)[0];
    const to = Math.min(next ?? from + 3, from + 3);
    const cols: Partial<Record<'numero' | 'importe' | 'media', string>> = {};
    for (let c = from; c < to; c++) {
      const h = at(c, g.row + 1);
      const key = h === 'NUMERO' ? 'numero' : /^IMPORTE\b/.test(h) ? 'importe' : /^P\. ?MEDIA\b/.test(h) ? 'media' : null;
      if (key) cols[key] = colName(c);
    }
    if (!cols.numero || !cols.media) throw new Error(`Faltan columnas en el grupo «${g.t}»`);
    const dataRow = all.filter((c) => c.col === 'A' && c.t === 'TOTAL SISTEMA' && c.row > g.row + 1).sort((a, b) => a.row - b.row)[0]?.row;
    if (!dataRow) throw new Error(`No está la fila «Total sistema» bajo el grupo «${g.t}»`);
    const val = (col: string) => {
      const ref = `${col}${dataRow}`;
      const cell = sheet.cells.get(ref);
      const v = sheet.raw.get(ref) ?? (typeof cell === 'string' ? cell.trim() : undefined);
      if (v === undefined || !/^\d+(\.\d+)?(E[+-]?\d+)?$/i.test(v)) throw new Error(`Falta la cifra ${ref} («${g.t}»)`);
      return v;
    };
    const out = { numero: val(cols.numero), importe: cols.importe ? val(cols.importe) : null, media: val(cols.media) };
    // Comprobación de coherencia (no se usa el resultado): la media publicada debe ser importe ÷ número.
    if (out.importe !== null && Math.abs(Number(out.importe) / Number(out.numero) - Number(out.media)) > 0.01) throw new Error(`La media de «${g.t}» no cuadra con importe ÷ número`);
    return out;
  };
  return { mes, total: group(['TOTAL PENSIONES', 'TOTAL']), jubilacion: group(['JUBILACION']) };
}

/** Lee un Excel REG<AAAAMM>.xlsx completo. */
export async function parsePensionesXlsx(bytes: Uint8Array): Promise<PensionesMonth> {
  return parsePensionesRegimen(await readXlsxSheet(bytes, /^(R.gimen_clase|REG2)$/));
}

/** Enlaces a los Excel «REG<AAAAMM>.xlsx» de una página del portal (URL completa, como la publica la página). */
export function findRegLinks(html: string): { mes: string; url: string }[] {
  const out = new Map<string, string>();
  for (const m of html.matchAll(/href="([^"]*\/REG(\d{4})(\d{2})\.xlsx[^"]*)"/g)) {
    const url = new URL(m[1]!.replaceAll('&amp;', '&'), PENSIONES_BASE).toString();
    if (!url.startsWith(`${PENSIONES_BASE}/`)) continue;
    out.set(`${m[2]}-${m[3]}`, url);
  }
  return [...out.entries()].map(([mes, url]) => ({ mes, url })).sort((a, b) => a.mes.localeCompare(b.mes));
}

const Num = z.string().regex(/^\d+(\.\d+)?(E[+-]?\d+)?$/i);
const Group = z.object({ numero: Num, importe: Num.nullable(), media: Num }).strict();
const Mes = z.object({
  mes: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  url: z.string().url().startsWith(`${PENSIONES_BASE}/`),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  total: Group,
  jubilacion: Group,
}).strict();
export const PensionesFileSchema = z.object({ descripcion: z.string(), extraido_el: z.string(), metodo: z.string(), meses: z.array(Mes).min(1) }).strict();
export type PensionesFile = z.infer<typeof PensionesFileSchema>;
export type PensionesEntry = z.infer<typeof Mes>;

const SERIES: Record<PensionesSeries, { group: 'total' | 'jubilacion'; name: string }> = {
  'media-total': { group: 'total', name: 'Pensión media contributiva del sistema (todas las clases), €/mes' },
  'media-jubilacion': { group: 'jubilacion', name: 'Pensión media de jubilación, €/mes' },
};

export function pensionesSeries(entries: PensionesEntry[], series: PensionesSeries, meta: Pick<SeriesResult, 'sourceUrl' | 'fetchedAt' | 'payloadSha256'>): SeriesResult {
  const def = SERIES[series];
  const sorted = [...entries].sort((a, b) => a.mes.localeCompare(b.mes));
  const observations: NormalizedObservation[] = sorted.map((e) => {
    const g = e[def.group];
    return {
      ...monthly(Number(e.mes.slice(0, 4)), Number(e.mes.slice(5, 7))),
      valueOriginal: g.media,
      // Céntimos de euro, como los publica la Seguridad Social en sus notas.
      valueNumeric: Math.round(Number(g.media) * 100) / 100,
      unit: '€/mes', dataStatus: 'desconocido' as const,
      sourceFlags: [`xlsx:${e.url}`, `sha256:${e.sha256}`, `numero:${g.numero}`, ...(g.importe ? [`importe:${g.importe}`] : [])],
      sourceSeriesCode: pensionesCode(series),
    };
  });
  return { connector: 'segsocial', sourceSeriesCode: pensionesCode(series), seriesName: def.name, unit: '€/mes', sourceUpdatedAt: null, ...meta, observations };
}

/** Histórico guardado + el Excel del último mes publicado si es más reciente. */
export async function fetchPensiones(series: PensionesSeries, opts: FetchOptions & { from?: string; file?: string } = {}): Promise<SeriesResult> {
  let text: string;
  try {
    text = readFileSync(opts.file ?? PENSIONES_FILE, 'utf8');
  } catch {
    throw new ConnectorError('Falta data/series/segsocial-pensiones.json (ejecute pensiones-extract)', 'segsocial', PENSIONES_PAGE);
  }
  const f = PensionesFileSchema.parse(JSON.parse(text));
  const entries = [...f.meses];
  const last = entries.map((e) => e.mes).sort().at(-1)!;
  const page = await fetchText('segsocial', PENSIONES_PAGE, { accept: 'text/html', timeoutMs: 60_000, ...opts });
  if (page.status !== 200) throw new ConnectorError(`HTTP ${page.status} en la página de pensiones`, 'segsocial', PENSIONES_PAGE, page.status);
  const latest = findRegLinks(page.text).at(-1);
  if (!latest) throw new ConnectorError('La página del último mes no enlaza ningún Excel REG<AAAAMM>.xlsx', 'segsocial', PENSIONES_PAGE);
  let meta = { sourceUrl: PENSIONES_PAGE, fetchedAt: page.fetchedAt, payloadSha256: page.sha256 };
  if (latest.mes > last) {
    const res = await fetchBytes('segsocial', latest.url, { accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', timeoutMs: 60_000, ...opts });
    let parsed: PensionesMonth;
    try { parsed = await parsePensionesXlsx(res.bytes); } catch (err) {
      throw new ConnectorError(`Excel de pensiones no reconocido: ${err instanceof Error ? err.message : String(err)}`, 'segsocial', latest.url);
    }
    if (parsed.mes !== latest.mes) throw new ConnectorError(`El Excel ${latest.mes} dice ser de ${parsed.mes}`, 'segsocial', latest.url);
    entries.push({ mes: parsed.mes, url: latest.url, sha256: res.sha256, total: parsed.total, jubilacion: parsed.jubilacion });
    meta = { sourceUrl: latest.url, fetchedAt: res.fetchedAt, payloadSha256: res.sha256 };
  }
  const out = pensionesSeries(entries, series, meta);
  return opts.from ? { ...out, observations: out.observations.filter((o) => o.periodStart >= opts.from!) } : out;
}
