// Listas de espera quirúrgica del Sistema Nacional de Salud (SISLE-SNS, Ministerio de Sanidad).
// El Ministerio solo publica informes en PDF (corte a 30 de junio y a 31 de diciembre). No hay vía automática:
//  1) el propietario autoriza descargar los informes (data/raw/sanidad/, fuera de Git);
//  2) `npm run sanidad-extract -w @ag/connectors` lee la fila «TOTAL» de la tabla «Distribución por especialidades»
//     (página 3) de forma determinista y comprueba que las diferencias que publica cada informe cuadran con el anterior;
//  3) el resultado se guarda en data/series/sanidad-listas-espera.json con el enlace, la página y la huella (sha256)
//     de cada PDF; este conector solo lee ese fichero. Nada se calcula: las cifras son las publicadas.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { semester } from './period.ts';
import { ConnectorError, type NormalizedObservation, type SeriesResult } from './types.ts';

export type SanidadSeries = 'leq-pacientes' | 'leq-tiempo-medio' | 'leq-mas-6-meses';
export const SANIDAD_FILE =
  // En la web (Cloudflare Workers) no hay import.meta.url ni ficheros: allí esta ruta no se usa y no debe romper la carga.
  typeof import.meta.url === 'string' && import.meta.url.startsWith('file:')
    ? resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data', 'series', 'sanidad-listas-espera.json')
    : 'data/series/sanidad-listas-espera.json';
export const SANIDAD_PAGE = 'https://www.sanidad.gob.es/estadEstudios/estadisticas/inforRecopilaciones/listaEspera.htm';

/** Número español: «853.740» → 853740; «17,70» → 17.7; «-2.952» → -2952. */
export function esNumber(s: string): number {
  if (!/^-?\d{1,3}(\.\d{3})*(,\d+)?$|^-?\d+(,\d+)?$/.test(s)) throw new Error(`Número no reconocido: «${s}»`);
  return Number(s.replaceAll('.', '').replace(',', '.'));
}

export interface SisleTotals {
  pacientes: string;
  tasa_por_1000: string;
  porcentaje_mas_6_meses: string;
  tiempo_medio_dias: string;
  /** Diferencias de pacientes que publica el propio informe (respecto a cortes anteriores). */
  diferencias_pacientes: string[];
  /** Diferencia del tiempo medio respecto al mismo corte del año anterior (última columna). */
  diferencia_tiempo: string | null;
}

/**
 * Lee la fila «TOTAL» de la tabla de especialidades (texto de pdftotext -raw de la página 3).
 * Orden de columnas publicado: total pacientes, 1 o 2 diferencias, tasa por 1.000 hab., % más de 6 meses,
 * tiempo medio (días) y 1 o 2 diferencias del tiempo medio. La tasa es la primera cifra con decimales.
 */
export function parseSisleTotals(pageText: string): SisleTotals {
  if (!/especialidades/i.test(pageText) || !/QUIR.RGICA/i.test(pageText)) throw new Error('La página no es la tabla de especialidades de la lista de espera quirúrgica');
  const rows = pageText.split(/\r?\n/).filter((l) => /^\s*TOTAL\s/.test(l));
  if (rows.length !== 1) throw new Error(`Se esperaba una fila TOTAL y hay ${rows.length}`);
  const t = rows[0]!.trim().split(/\s+/).slice(1);
  const iRate = t.findIndex((x) => /^-?\d+,\d+$/.test(x));
  if (iRate < 2 || iRate > 3 || t.length < iRate + 3) throw new Error(`Fila TOTAL con forma inesperada: ${t.join(' ')}`);
  t.forEach(esNumber); // todas deben ser cifras
  const pct = t[iRate + 1]!;
  if (!/,/.test(pct) || esNumber(pct) < 0 || esNumber(pct) > 100) throw new Error(`Porcentaje no válido: ${pct}`);
  const rest = t.slice(iRate + 3);
  return {
    pacientes: t[0]!,
    diferencias_pacientes: t.slice(1, iRate),
    tasa_por_1000: t[iRate]!,
    porcentaje_mas_6_meses: pct,
    tiempo_medio_dias: t[iRate + 2]!,
    diferencia_tiempo: rest.length ? rest[0]! : null,
  };
}

const Informe = z.object({
  corte: z.string().regex(/^\d{4}-(06-30|12-31)$/),
  url: z.string().url().startsWith('https://www.sanidad.gob.es/'),
  pagina: z.number().int().min(1),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  nota: z.string().nullable(),
  pacientes: z.string(),
  tasa_por_1000: z.string(),
  porcentaje_mas_6_meses: z.string(),
  tiempo_medio_dias: z.string(),
}).strict();
export const SanidadFileSchema = z.object({
  descripcion: z.string(),
  extraido_el: z.string(),
  metodo: z.string(),
  informes: z.array(Informe).min(1),
}).strict();
export type SanidadFile = z.infer<typeof SanidadFileSchema>;

const SERIES: Record<SanidadSeries, { field: 'pacientes' | 'tiempo_medio_dias' | 'porcentaje_mas_6_meses'; unit: string; name: string }> = {
  'leq-pacientes': { field: 'pacientes', unit: 'pacientes', name: 'Pacientes en lista de espera quirúrgica (estructural)' },
  'leq-tiempo-medio': { field: 'tiempo_medio_dias', unit: 'días', name: 'Tiempo medio de espera para una operación (días)' },
  'leq-mas-6-meses': { field: 'porcentaje_mas_6_meses', unit: '%', name: 'Pacientes que llevan más de 6 meses esperando una operación (%)' },
};
export const sanidadCode = (s: SanidadSeries) => `sanidad:sisle:${s}`;

export function sanidadSeriesFromFile(text: string, series: SanidadSeries, fetchedAt = new Date().toISOString()): SeriesResult {
  const f = SanidadFileSchema.parse(JSON.parse(text));
  const def = SERIES[series];
  const sorted = [...f.informes].sort((a, b) => a.corte.localeCompare(b.corte));
  const observations: NormalizedObservation[] = sorted.map((i) => {
    const r = semester(Number(i.corte.slice(0, 4)), i.corte.slice(5, 7) === '06' ? 1 : 2);
    return {
      ...r, valueOriginal: i[def.field], valueNumeric: esNumber(i[def.field]), unit: def.unit, dataStatus: 'desconocido' as const,
      sourceFlags: [`pdf:${i.url}`, `pagina:${i.pagina}`, `sha256:${i.sha256}`, ...(i.nota ? [`nota:${i.nota}`] : [])],
      sourceSeriesCode: sanidadCode(series),
    };
  });
  const last = sorted[sorted.length - 1]!;
  return {
    connector: 'sanidad', sourceSeriesCode: sanidadCode(series), sourceUrl: last.url, seriesName: def.name, unit: def.unit,
    sourceUpdatedAt: null, fetchedAt, payloadSha256: last.sha256, observations,
  };
}

export function fetchSanidadListas(series: SanidadSeries, opts: { from?: string; file?: string } = {}): Promise<SeriesResult> {
  let text: string;
  try {
    text = readFileSync(opts.file ?? SANIDAD_FILE, 'utf8');
  } catch {
    return Promise.reject(new ConnectorError('Falta data/series/sanidad-listas-espera.json (ejecute sanidad-extract)', 'sanidad', SANIDAD_PAGE));
  }
  const out = sanidadSeriesFromFile(text, series);
  return Promise.resolve(opts.from ? { ...out, observations: out.observations.filter((o) => o.periodStart >= opts.from!) } : out);
}
