// Llegadas irregulares a España (Ministerio del Interior, «Informe quincenal de inmigración irregular»).
// La web del Ministerio rechaza a los programas automáticos (403, comprobado el 02-12-2026; no se elude, T-061):
//  1) el propietario descarga los PDF con su navegador en data/raw/interior/ (guía 06; fuera de Git);
//  2) `npm run interior-extract -w @ag/connectors` lee cada informe con pdftotext -layout, localiza cada cifra por el
//     título de su sección, comprueba que las partes suman el total y que las columnas del año anterior cuadran con los
//     informes anteriores (o anota la revisión), y guarda el resultado en data/series/interior-llegadas.json con la huella
//     (sha256) de cada PDF;
//  3) este conector solo lee ese fichero.
// Los informes dan cifras ACUMULADAS desde el 1 de enero. Para poder comparar meses de años distintos, la serie principal
// es la suma de los últimos 12 meses, calculada de forma determinista (sin IA) con cifras publicadas:
//     12 meses a fin del mes M del año A = acumulado A hasta M + total del año A−1 − acumulado A−1 hasta M
// donde «acumulado A−1 hasta M» es la columna del año anterior del mismo informe y «total del año A−1» la cifra más
// reciente publicada para ese año. En diciembre coincide con el total del año.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { annual, monthly } from './period.ts';
import { esNumber } from './sanidad.ts';
import { ConnectorError, type NormalizedObservation, type SeriesResult } from './types.ts';

export type InteriorSeries = 'llegadas-12-meses' | 'llegadas-anual';
export const INTERIOR_FILE =
  // En la web (Cloudflare Workers) no hay import.meta.url ni ficheros: allí esta ruta no se usa y no debe romper la carga.
  typeof import.meta.url === 'string' && import.meta.url.startsWith('file:')
    ? resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data', 'series', 'interior-llegadas.json')
    : 'data/series/interior-llegadas.json';
export const INTERIOR_SITE = 'https://www.interior.gob.es/';

export const SECTIONS = {
  total: /TOTAL INMIGRANTES LLEGADOS A ESPAÑA POR VÍA MARÍTIMA Y TERRESTRE/,
  maritima: /TOTAL INMIGRANTES LLEGADOS A ESPAÑA POR VÍA MARÍTIMA\s*$/,
  peninsula_baleares: /INMIGRANTES LLEGADOS A LA PENÍNSULA Y BALEARES POR VÍA MARÍTIMA/,
  canarias: /INMIGRANTES LLEGADOS A CANARIAS POR VÍA MARÍTIMA/,
  ceuta_mar: /INMIGRANTES LLEGADOS A CEUTA POR VÍA MARÍTIMA/,
  melilla_mar: /INMIGRANTES LLEGADOS A MELILLA POR VÍA MARÍTIMA/,
  terrestre: /TOTAL INMIGRANTES LLEGADOS A CEUTA Y MELILLA POR VÍA TERRESTRE/,
  ceuta_tierra: /TOTAL INMIGRANTES LLEGADOS A CEUTA POR VÍA TERRESTRE/,
  melilla_tierra: /TOTAL INMIGRANTES LLEGADOS A MELILLA POR VÍA TERRESTRE/,
} as const;
export type SectionKey = keyof typeof SECTIONS;

const MONTHS: Record<string, number> = {
  enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, octubre: 10, noviembre: 11, diciembre: 12,
};
const NUM = String.raw`\d{1,3}(?:\.\d{3})+|\d+`;
// Las cifras pueden llevar un asterisco de llamada a una nota del Ministerio (p. ej., «1.845*»): la nota se guarda aparte.
const PAIR = new RegExp(`^\\s*(${NUM})\\*?\\s+(${NUM})\\*?\\s*$`);

export interface ParsedReport {
  /** Año del informe y día final del acumulado (AAAA-MM-DD). */
  year: number;
  corte: string;
  /** Para cada sección: [acumulado del año, acumulado del mismo periodo del año anterior], tal como se publican. */
  values: Record<SectionKey, [string, string]>;
}

/** Lee un informe (texto de pdftotext -layout). Lanza un error si falta algo: nunca se adivina una cifra. */
export function parseInteriorReport(text: string): ParsedReport {
  const head = /INMIGRACI[ÓO]N IRREGULAR (\d{4})[\s\S]*?DATOS ACUMULADOS DEL 1 (?:DE )?ENERO AL (\d{1,2}) (?:DE )?([A-ZÁÉÍÓÚ]+)/i.exec(text);
  if (!head) throw new Error('No se encuentran el año y la fecha final en la portada');
  const year = Number(head[1]);
  const month = MONTHS[head[3]!.toLowerCase()];
  if (!month) throw new Error(`Mes no reconocido: ${head[3]}`);
  const corte = `${year}-${String(month).padStart(2, '0')}-${head[2]!.padStart(2, '0')}`;
  const lines = text.split(/\r?\n/);
  const values = {} as Record<SectionKey, [string, string]>;
  for (const [key, re] of Object.entries(SECTIONS) as [SectionKey, RegExp][]) {
    const at = lines.findIndex((l) => re.test(l.trim()));
    if (at < 0) throw new Error(`Falta la sección «${key}»`);
    let found: [string, string] | null = null;
    for (const l of lines.slice(at + 1, at + 20)) {
      if (/LLEGADOS A/.test(l)) break; // empieza otra sección
      const m = PAIR.exec(l);
      if (!m) continue;
      if (m[1] === String(year) && m[2] === String(year - 1)) continue; // la fila con los años de las columnas
      found = [m[1]!, m[2]!];
      break;
    }
    if (!found) throw new Error(`Sección «${key}»: no se encuentran las dos cifras`);
    values[key] = found;
  }
  return { year, corte, values };
}

/** Notas del Ministerio marcadas con asterisco (texto de pdftotext -raw): se conservan literalmente junto a las cifras. */
export function extractNotes(raw: string): string[] {
  const lines = raw.split(/\r?\n/);
  const out: string[] = [];
  lines.forEach((l, i) => {
    if (!/^\s*\*/.test(l)) return;
    let note = l.replace(/^\s*\*\s*/, '').trim();
    for (const next of lines.slice(i + 1, i + 4)) {
      if (!/^\s*[a-záéíóúñ]/.test(next)) break; // la nota sigue en la línea siguiente si empieza en minúscula
      note += ` ${next.trim()}`;
    }
    if (note.length > 20 && !out.includes(note)) out.push(note);
  });
  return out;
}

/** Comprobaciones internas de un informe: las partes suman el total, en las dos columnas. Devuelve los fallos. */
export function checkReportSums(r: ParsedReport): { col: 0 | 1; msg: string }[] {
  const out: { col: 0 | 1; msg: string }[] = [];
  for (const col of [0, 1] as const) {
    const v = (k: SectionKey) => esNumber(r.values[k][col]);
    const label = col === 0 ? String(r.year) : String(r.year - 1);
    if (v('maritima') + v('terrestre') !== v('total')) out.push({ col, msg: `${label}: marítima + terrestre ≠ total` });
    const routes = v('peninsula_baleares') + v('canarias') + v('ceuta_mar') + v('melilla_mar');
    if (routes !== v('maritima')) out.push({ col, msg: `${label}: las rutas marítimas suman ${routes} y el total marítimo publicado es ${r.values.maritima[col]}` });
    if (v('ceuta_tierra') + v('melilla_tierra') !== v('terrestre')) out.push({ col, msg: `${label}: Ceuta + Melilla ≠ total terrestre` });
  }
  return out;
}

const Informe = z.object({
  archivo: z.string().regex(/\.pdf$/i),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  anio: z.number().int(),
  corte: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  total: z.tuple([z.string(), z.string()]),
  maritima: z.tuple([z.string(), z.string()]),
  terrestre: z.tuple([z.string(), z.string()]),
  canarias: z.tuple([z.string(), z.string()]),
  peninsula_baleares: z.tuple([z.string(), z.string()]),
  ceuta_melilla_mar: z.tuple([z.string(), z.string()]),
  /** false si las cifras del año anterior de este informe no cuadran entre sí (errata): entonces no se usan. */
  columna_anterior_fiable: z.boolean(),
  /** Notas del Ministerio con asterisco, literales (p. ej., entradas que no se incluyen en las cifras de Ceuta). */
  notas: z.array(z.string()),
}).strict();
export const InteriorFileSchema = z.object({
  descripcion: z.string(),
  extraido_el: z.string(),
  metodo: z.string(),
  revisiones: z.array(z.string()),
  erratas: z.array(z.string()),
  informes: z.array(Informe).min(1),
}).strict();
export type InteriorFile = z.infer<typeof InteriorFileSchema>;
export type InteriorInforme = z.infer<typeof Informe>;

export const interiorCode = (s: InteriorSeries) => `interior:inmigracion-irregular:${s}`;
const isYearEnd = (corte: string) => corte.endsWith('-12-31');
const isMonthEnd = (corte: string) => {
  const [y, m, d] = corte.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m, 0)).getUTCDate() === d;
};

/**
 * Total de cada año completo: la cifra MÁS RECIENTE publicada (el Ministerio revisa las cifras provisionales; la columna
 * del año anterior del informe de diciembre siguiente prevalece sobre el informe de diciembre del propio año).
 */
export function yearTotals(informes: InteriorInforme[]): Map<number, { value: string; from: InteriorInforme; revised: boolean }> {
  const out = new Map<number, { value: string; from: InteriorInforme; revised: boolean }>();
  const dec = informes.filter((i) => isYearEnd(i.corte)).sort((a, b) => a.corte.localeCompare(b.corte));
  for (const i of dec) {
    // En orden cronológico: el informe de diciembre de A fija A (si nadie lo ha fijado) y sustituye a A−1 (más reciente).
    if (!out.has(i.anio)) out.set(i.anio, { value: i.total[0], from: i, revised: false });
    if (i.columna_anterior_fiable) out.set(i.anio - 1, { value: i.total[1], from: i, revised: true });
  }
  return out;
}

export function interiorSeriesFromFile(text: string, series: InteriorSeries, fetchedAt = new Date().toISOString()): SeriesResult {
  const f = InteriorFileSchema.parse(JSON.parse(text));
  const informes = [...f.informes].sort((a, b) => a.corte.localeCompare(b.corte));
  const totals = yearTotals(informes);
  const flags = (i: InteriorInforme) => [`pdf:${i.archivo}`, `sha256:${i.sha256}`, `corte:${i.corte}`, ...i.notas.map((n) => `nota:Ministerio del Interior: ${n}`)];
  let observations: NormalizedObservation[];
  if (series === 'llegadas-anual') {
    observations = [...totals.entries()].sort((a, b) => a[0] - b[0]).map(([year, t]) => ({
      ...annual(year), valueOriginal: t.value, valueNumeric: esNumber(t.value), unit: 'personas', dataStatus: 'provisional' as const,
      sourceFlags: [...flags(t.from), ...(t.revised ? [`nota:Cifra del informe de ${t.from.anio} (columna del año anterior), más reciente que la del informe de ${year}.`] : [])],
      sourceSeriesCode: interiorCode(series),
    }));
  } else {
    observations = [];
    for (const [year, t] of [...totals.entries()].sort((a, b) => a[0] - b[0])) {
      observations.push({
        ...monthly(year, 12), valueOriginal: t.value, valueNumeric: esNumber(t.value), unit: 'personas', dataStatus: 'provisional',
        sourceFlags: [...flags(t.from), 'calculo:en diciembre, los últimos 12 meses son el total del año'], sourceSeriesCode: interiorCode(series),
      });
    }
    for (const i of informes.filter((x) => !isYearEnd(x.corte) && isMonthEnd(x.corte))) {
      const prevTotal = totals.get(i.anio - 1);
      if (!prevTotal || !i.columna_anterior_fiable) continue; // sin el total del año anterior, o con errata, no se calcula
      const v = esNumber(i.total[0]) + esNumber(prevTotal.value) - esNumber(i.total[1]);
      const m = Number(i.corte.slice(5, 7));
      observations.push({
        ...monthly(i.anio, m), valueOriginal: String(v), valueNumeric: v, unit: 'personas', dataStatus: 'provisional',
        sourceFlags: [...flags(i), `calculo:${i.total[0]} (acumulado ${i.anio}) + ${prevTotal.value} (total ${i.anio - 1}, informe ${prevTotal.from.archivo}) − ${i.total[1]} (acumulado ${i.anio - 1} hasta el mismo día)`],
        sourceSeriesCode: interiorCode(series),
      });
    }
    observations.sort((a, b) => a.periodStart.localeCompare(b.periodStart));
  }
  const last = informes[informes.length - 1]!;
  return {
    connector: 'interior', sourceSeriesCode: interiorCode(series), sourceUrl: INTERIOR_SITE,
    seriesName: series === 'llegadas-anual' ? 'Inmigrantes llegados a España de forma irregular (año completo)' : 'Inmigrantes llegados a España de forma irregular en los últimos 12 meses',
    unit: 'personas', sourceUpdatedAt: null, fetchedAt, payloadSha256: last.sha256, observations,
  };
}

export function fetchInteriorLlegadas(series: InteriorSeries, opts: { from?: string; file?: string } = {}): Promise<SeriesResult> {
  let text: string;
  try {
    text = readFileSync(opts.file ?? INTERIOR_FILE, 'utf8');
  } catch {
    return Promise.reject(new ConnectorError('Falta data/series/interior-llegadas.json (ejecute interior-extract)', 'interior', INTERIOR_SITE));
  }
  const out = interiorSeriesFromFile(text, series);
  return Promise.resolve(opts.from ? { ...out, observations: out.observations.filter((o) => o.periodStart >= opts.from!) } : out);
}
