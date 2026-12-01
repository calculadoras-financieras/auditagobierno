// Conector del SEPE: paro registrado mensual (datos abiertos «Paro registrado por municipio», un CSV por año en
// sede.sepe.gob.es, publicado en datos.gob.es). robots.txt de sede.sepe.gob.es: la ruta de datos abiertos está permitida
// (comprobado el 02-12-2026). La web www.sepe.es prohíbe el acceso a asistentes de IA y NO se usa.
// El total de España es la SUMA de los municipios. El SEPE no da la cifra exacta de los municipios con menos de 5
// parados («<5»): esos municipios no se suman y su número se guarda en sourceFlags («municipios_<5:N»). Por eso la suma
// puede quedar unos miles de personas por debajo del total que el Ministerio publica en sus notas.
import { fetchBytes, type FetchOptions } from './http.ts';
import { monthly } from './period.ts';
import { splitSemicolon } from './segsocial.ts';
import { ConnectorError, type NormalizedObservation, type SeriesResult } from './types.ts';

export const sepeParoUrl = (year: number) =>
  `https://sede.sepe.gob.es/es/portaltrabaja/resources/sede/datos_abiertos/datos/Paro_por_municipios_${year}_csv.csv`;
export const SEPE_CODE = 'sepe:paro-registrado:suma-municipios';
/** Primer año con fichero CSV anual (los anteriores solo están en Excel por semestres). */
export const SEPE_FIRST_CSV_YEAR = 2019;

export function parseSepeParo(text: string, meta: Pick<SeriesResult, 'sourceUrl' | 'fetchedAt' | 'payloadSha256'>): NormalizedObservation[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const hIdx = lines.findIndex((l) => /^C.digo mes/i.test(l.trim()));
  if (hIdx < 0) throw new ConnectorError('No se encuentra la cabecera «Código mes»', 'sepe', meta.sourceUrl);
  const header = splitSemicolon(lines[hIdx]!);
  const col = header.findIndex((h) => /^total Paro Registrado$/i.test(h));
  if (col < 0) throw new ConnectorError('No se encuentra la columna «total Paro Registrado»', 'sepe', meta.sourceUrl);
  const sum = new Map<string, number>();
  const small = new Map<string, number>();
  for (const l of lines.slice(hIdx + 1)) {
    const c = splitSemicolon(l);
    const p = c[0] ?? '';
    if (!/^\d{6}$/.test(p)) continue;
    const v = c[col] ?? '';
    if (/^\d+$/.test(v)) sum.set(p, (sum.get(p) ?? 0) + Number(v));
    else if (v === '<5') small.set(p, (small.get(p) ?? 0) + 1);
    else throw new ConnectorError(`Valor no reconocido en ${p}: «${v}»`, 'sepe', meta.sourceUrl);
  }
  return [...sum.keys()].sort().map((p) => ({
    ...monthly(Number(p.slice(0, 4)), Number(p.slice(4))),
    valueOriginal: String(sum.get(p)),
    valueNumeric: sum.get(p)!,
    unit: 'personas',
    dataStatus: 'desconocido' as const,
    sourceFlags: [`municipios_<5:${small.get(p) ?? 0}`],
    sourceSeriesCode: SEPE_CODE,
  }));
}

export async function fetchSepeParo(opts: FetchOptions & { from?: string; toYear?: number } = {}): Promise<SeriesResult> {
  const fromYear = Math.max(SEPE_FIRST_CSV_YEAR, Number((opts.from ?? `${new Date().getUTCFullYear() - 1}`).slice(0, 4)));
  const toYear = opts.toYear ?? new Date().getUTCFullYear();
  const observations: NormalizedObservation[] = [];
  let last: { url: string; fetchedAt: string; sha256: string } | undefined;
  for (let y = fromYear; y <= toYear; y++) {
    let res;
    try {
      res = await fetchBytes('sepe', sepeParoUrl(y), { timeoutMs: 180_000, ...opts });
    } catch (e) {
      // El fichero del año en curso aparece con el primer dato de enero: si aún no existe, se para sin error.
      if (y === toYear && y > fromYear) break;
      throw e;
    }
    observations.push(...parseSepeParo(new TextDecoder('windows-1252').decode(res.bytes), { sourceUrl: res.url, fetchedAt: res.fetchedAt, payloadSha256: res.sha256 }));
    last = { url: res.url, fetchedAt: res.fetchedAt, sha256: res.sha256 };
  }
  if (!last) throw new ConnectorError('No se ha descargado ningún fichero', 'sepe', sepeParoUrl(fromYear));
  return {
    connector: 'sepe', sourceSeriesCode: SEPE_CODE, sourceUrl: last.url, seriesName: 'Paro registrado (suma de los municipios)',
    unit: 'personas', sourceUpdatedAt: null, fetchedAt: last.fetchedAt, payloadSha256: last.sha256,
    observations: opts.from ? observations.filter((o) => o.periodStart >= opts.from!) : observations,
  };
}
