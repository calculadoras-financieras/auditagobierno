// Referencias del Consejo de Ministros (La Moncloa). robots.txt de www.lamoncloa.gob.es: no prohíbe nada (02-12-2026).
// Cada referencia tiene un «SUMARIO» con un <h3> por ministerio y una lista <ul><li> con cada acuerdo, real decreto,
// proyecto de ley… Se leen solo esos títulos (texto oficial breve) y el enlace; no se copia el contenido completo.
import { fetchText, type FetchOptions } from './http.ts';
import { ConnectorError } from './types.ts';

export const MONCLOA_BASE = 'https://www.lamoncloa.gob.es';
export const MONCLOA_INDEX = `${MONCLOA_BASE}/consejodeministros/referencias/Paginas/index.aspx`;

export type CmItemType = 'proyecto_ley' | 'anteproyecto_ley' | 'real_decreto_ley' | 'real_decreto' | 'acuerdo' | 'informe' | 'otro';
export interface CmItem { ministry: string; type: CmItemType; title: string }
export interface CmReference { date: string; url: string; items: CmItem[] }

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú',
  Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', ntilde: 'ñ', Ntilde: 'Ñ', uuml: 'ü', Uuml: 'Ü', ordm: 'º', ordf: 'ª',
  laquo: '«', raquo: '»', euro: '€', ndash: '–', mdash: '—', hellip: '…', iexcl: '¡', iquest: '¿', middot: '·', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’',
};
/** Quita etiquetas y traduce entidades HTML (las de uso común en castellano y las numéricas). */
export function htmlText(s: string): string {
  return s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => NAMED[n] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
}

export function cmItemType(title: string): CmItemType {
  const t = title.trim();
  if (/^ANTEPROYECTO DE LEY/i.test(t)) return 'anteproyecto_ley';
  if (/^PROYECTO DE LEY/i.test(t)) return 'proyecto_ley';
  if (/^REAL DECRETO-LEY/i.test(t)) return 'real_decreto_ley';
  if (/^REAL DECRETO/i.test(t)) return 'real_decreto';
  if (/^A ?CUERDO/i.test(t)) return 'acuerdo'; // a veces el Ministerio escribe «A CUERDO»
  if (/^INFORME/i.test(t)) return 'informe';
  return 'otro';
}

/** Fecha de la referencia a partir de su dirección («…/2026/20261201-referencia-…»). */
export function cmDateFromUrl(url: string): string | null {
  const m = /\/(\d{4})(\d{2})(\d{2})-referencia/i.exec(url);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

/** Enlaces a referencias que aparecen en el índice, de la más reciente a la más antigua. */
export function parseCmIndex(html: string): string[] {
  const urls = new Set<string>();
  for (const m of html.matchAll(/href="([^"]*\/consejodeministros\/referencias\/Paginas\/\d{4}\/\d{8}-referencia[^"]*\.aspx)"/gi)) {
    urls.add(m[1]!.startsWith('http') ? m[1]! : `${MONCLOA_BASE}${m[1]}`);
  }
  return [...urls].sort((a, b) => (cmDateFromUrl(b) ?? '').localeCompare(cmDateFromUrl(a) ?? ''));
}

/** Lee el sumario de una referencia: ministerio y título de cada asunto. */
export function parseCmReference(html: string, url: string): CmReference {
  const date = cmDateFromUrl(url);
  if (!date) throw new ConnectorError('La dirección no es la de una referencia del Consejo de Ministros', 'moncloa', url);
  const start = html.search(/<h2[^>]*>\s*SUMARIO\s*<\/h2>/i);
  if (start < 0) throw new ConnectorError('La referencia no tiene la sección «SUMARIO»', 'moncloa', url);
  // El sumario termina en el siguiente <h2> (el desarrollo de cada asunto) o al cerrar el cuerpo del artículo.
  const rest = html.slice(start).replace(/^<h2[^>]*>[\s\S]*?<\/h2>/i, '');
  const endH2 = rest.search(/<h2[\s>]/i);
  const endSection = rest.search(/<\/section>/i);
  const end = Math.min(...[endH2, endSection].filter((x) => x >= 0), rest.length);
  const sumario = rest.slice(0, end);
  const items: CmItem[] = [];
  let ministry = '';
  for (const m of sumario.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>|<li[^>]*>([\s\S]*?)<\/li>/gi)) {
    if (m[1] !== undefined) { ministry = htmlText(m[1]); continue; }
    const title = htmlText(m[2] ?? '');
    if (!title) continue;
    if (!ministry) throw new ConnectorError('Asunto del sumario sin ministerio', 'moncloa', url);
    items.push({ ministry, type: cmItemType(title), title });
  }
  if (items.length === 0) throw new ConnectorError('El sumario no tiene asuntos', 'moncloa', url);
  return { date, url, items };
}

export async function fetchCmIndex(opts: FetchOptions = {}): Promise<string[]> {
  const res = await fetchText('moncloa', MONCLOA_INDEX, { accept: 'text/html', ...opts });
  if (res.status !== 200) throw new ConnectorError(`Índice de referencias: HTTP ${res.status}`, 'moncloa', MONCLOA_INDEX, res.status);
  return parseCmIndex(res.text);
}

export async function fetchCmReference(url: string, opts: FetchOptions = {}): Promise<CmReference> {
  const res = await fetchText('moncloa', url, { accept: 'text/html', ...opts });
  if (res.status !== 200) throw new ConnectorError(`Referencia: HTTP ${res.status}`, 'moncloa', url, res.status);
  return parseCmReference(res.text, url);
}
