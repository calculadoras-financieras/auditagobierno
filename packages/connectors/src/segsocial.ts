// Conector de la Seguridad Social: afiliados medios mensuales (datos abiertos, PX-Web).
// Tabla «Afiliados medios por Período, País, Régimen y Sexo» de PX-Web (CSV, Windows-1252, separado por «;»), pedida
// con el formulario de la propia tabla (ver pxweb.ts). robots.txt de w6.seg-social.es: no hay (404, 22-12-2026).
// No se modifica ninguna cifra: se toma la fila «TOTAL» (todas las nacionalidades) y, para los extranjeros,
// TOTAL menos la fila de España (resta exacta, sin estimaciones). La media se redondea a la unidad en valueNumeric;
// el valor original con decimales se conserva en valueOriginal.
import type { FetchOptions } from './http.ts';
import { monthly } from './period.ts';
import { fetchPxWebCsv } from './pxweb.ts';
import { ConnectorError, type NormalizedObservation, type SeriesResult } from './types.ts';

export const SEGSOCIAL_AFILIADOS_URL = 'https://w6.seg-social.es/PXWeb/pxweb/es/Afiliados%20en%20alta%20laboral/Afiliados%20en%20alta%20laboral__Afiliados%20Medios%20Extranjeros/2m.%20Afiliados%20Total%20Sistema%20por%20sexo,%20pais%20y%20regimen.px/';
export type SegSocialSeries = 'total' | 'extranjeros' | 'autonomos';
/** Columnas del Régimen Especial de Trabajadores Autónomos (RETA): general (NO SETA) y agrarios por cuenta propia (SETA). */
const RETA_COLS = [/^R.GIMEN ESPECIAL TRABAJADORES AUT.NOMOS\(NO SETA\) TOTAL SEXO$/i, /^R.GIMEN ESPECIAL TRABAJADORES AUT.NOMOS\(SETA\) TOTAL SEXO$/i];

/** Separa una línea «;» respetando las comillas. */
export function splitSemicolon(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let q = false;
  for (const ch of line) {
    if (ch === '"') q = !q;
    else if (ch === ';' && !q) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

const num = (s: string) => {
  const v = Number(s.replace(',', '.'));
  if (!Number.isFinite(v)) throw new Error(`Cifra no numérica: «${s}»`);
  return v;
};

export function parseSegSocialAfiliados(text: string, series: SegSocialSeries, meta: Pick<SeriesResult, 'sourceUrl' | 'fetchedAt' | 'payloadSha256'>): SeriesResult {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const title = lines[0] ?? '';
  if (!/Afiliados medios/i.test(title)) throw new ConnectorError(`Título inesperado: «${title.slice(0, 80)}»`, 'segsocial', meta.sourceUrl);
  const header = splitSemicolon(lines[1] ?? '');
  if (header[0] !== 'Período' || header[1] !== 'País' || header[2] !== 'TOTAL REGIMEN TOTAL SEXO') {
    throw new ConnectorError(`Cabecera inesperada: ${header.slice(0, 3).join(' | ')}`, 'segsocial', meta.sourceUrl);
  }
  const total = new Map<string, number>();
  const spain = new Map<string, number>();
  const original = new Map<string, string>();
  // Autónomos: suma exacta de las dos columnas del RETA en la fila TOTAL (todas las nacionalidades).
  const retaIdx = RETA_COLS.map((re) => header.findIndex((h) => re.test(h)));
  if (series === 'autonomos' && retaIdx.some((i) => i < 0)) throw new ConnectorError('No se encuentran las columnas del RETA', 'segsocial', meta.sourceUrl);
  const reta = new Map<string, { v: number; o: string }>();
  for (const l of lines.slice(2)) {
    const c = splitSemicolon(l);
    const p = c[0] ?? '';
    if (!/^\d{6}$/.test(p)) continue;
    const pais = (c[1] ?? '').toUpperCase();
    if (pais === 'TOTAL') {
      total.set(p, num(c[2] ?? ''));
      original.set(p, c[2] ?? '');
      if (series === 'autonomos') {
        const parts = retaIdx.map((i) => c[i] ?? '');
        reta.set(p, { v: parts.reduce((s, x) => s + num(x), 0), o: parts.join(' + ') });
      }
    }
    else if (/^\d+\.\s*ESPAÑA$/.test(pais)) spain.set(p, num(c[2] ?? ''));
  }
  if (total.size === 0) throw new ConnectorError('No hay filas «TOTAL»', 'segsocial', meta.sourceUrl);
  const code = `segsocial:afiliados-medios:${series}`;
  const observations: NormalizedObservation[] = [];
  for (const p of [...total.keys()].sort()) {
    const t = total.get(p)!;
    let value = t;
    let valueOriginal = original.get(p)!;
    if (series === 'autonomos') {
      const r = reta.get(p);
      if (!r) throw new ConnectorError(`Faltan las columnas del RETA en ${p}`, 'segsocial', meta.sourceUrl);
      value = r.v;
      valueOriginal = r.o;
    }
    if (series === 'extranjeros') {
      const es = spain.get(p);
      if (es === undefined) throw new ConnectorError(`Falta la fila de España en ${p}`, 'segsocial', meta.sourceUrl);
      value = t - es;
      valueOriginal = `${original.get(p)} − ${es}`;
    }
    const r = monthly(Number(p.slice(0, 4)), Number(p.slice(4)));
    observations.push({ ...r, valueOriginal, valueNumeric: Math.round(value), unit: 'personas', dataStatus: 'desconocido', sourceFlags: [], sourceSeriesCode: code });
  }
  return {
    connector: 'segsocial', sourceSeriesCode: code, sourceUrl: meta.sourceUrl,
    seriesName: series === 'total' ? 'Afiliados medios a la Seguridad Social (total)'
      : series === 'autonomos' ? 'Afiliados medios al Régimen Especial de Trabajadores Autónomos (RETA, incluido el SETA)'
      : 'Afiliados medios a la Seguridad Social de nacionalidad extranjera',
    unit: 'personas', sourceUpdatedAt: null, fetchedAt: meta.fetchedAt, payloadSha256: meta.payloadSha256, observations,
  };
}

export async function fetchSegSocialAfiliados(series: SegSocialSeries, opts: FetchOptions & { from?: string } = {}): Promise<SeriesResult> {
  // Solo lo necesario: meses desde «from», filas TOTAL y España, todos los regímenes y «TOTAL SEXO».
  const first = (opts.from ?? '2018-01').slice(0, 7).replace('-', '');
  const res = await fetchPxWebCsv('segsocial', SEGSOCIAL_AFILIADOS_URL, (text, list) =>
    list === 0 ? /^\d{6}$/.test(text) && text >= first
      : list === 1 ? text === 'TOTAL' || /^\d+\.\s*España$/i.test(text)
      : list === 2 ? true
      : text === 'TOTAL SEXO', 4, opts);
  const text = new TextDecoder('windows-1252').decode(res.bytes);
  const out = parseSegSocialAfiliados(text, series, { sourceUrl: res.url, fetchedAt: res.fetchedAt, payloadSha256: res.sha256 });
  return opts.from ? { ...out, observations: out.observations.filter((o) => o.periodStart >= opts.from!) } : out;
}
