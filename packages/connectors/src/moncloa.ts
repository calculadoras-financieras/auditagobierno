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
  laquo: '«', raquo: '»', euro: '€', ndash: '–', mdash: '—', bull: '•', ccedil: 'ç', Ccedil: 'Ç', agrave: 'à', egrave: 'è', ograve: 'ò', hellip: '…', iexcl: '¡', iquest: '¿', middot: '·', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’',
};
// Etiquetas «en línea»: cambian el aspecto de unas letras, pero no separan palabras (La Moncloa escribe a veces
// «R<span>EAL DECRETO-LEY»). Todas las demás (párrafos, listas, saltos de línea…) sí separan.
const INLINE_TAGS = /(?:<\/?(?:a|abbr|b|big|em|font|i|ins|mark|s|small|span|strong|sub|sup|u)(?:\s[^>]*)?>)+/gi;
const JOIN = '\u0001';
const INVISIBLE = /[\u00ad\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g;
/**
 * Quita etiquetas y traduce entidades HTML (las de uso común en castellano y las numéricas). Una etiqueta en línea une lo
 * que tiene a los lados, salvo que el cambio de mayúsculas a minúsculas (o al revés) delate dos palabras a las que les
 * falta el espacio: «DECRETO</span>por» son dos palabras; «A</span>cuerdo», una.
 */
export function htmlText(s: string): string {
  return s
    .replaceAll(JOIN, ' ')
    .replace(INLINE_TAGS, JOIN)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => NAMED[n] ?? m)
    .replace(INVISIBLE, '')
    .replace(/(\p{Lu}{2}|\p{Ll})\u0001+(?=(\p{L}))/gu, (_, left: string, right: string) => (isUpper(left) === isUpper(right) ? left : `${left} `))
    .replaceAll(JOIN, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const isUpper = (s: string) => /^\p{Lu}/u.test(s);
/** Solo letras y cifras, en mayúsculas y sin tildes: «R EAL DECRETO–LEY» y «Real Decreto-ley» quedan igual. */
const letters = (s: string) => s.normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toUpperCase();
/** Algunos asuntos llevan delante «Compromisos del Plan de Recuperación… (C15, I2).» y después la norma o el acuerdo. */
const PLAN_PREFIX = /^\s*Compromisos? del Plan de Recuperaci[oó]n[^(]*\([^)]*\)\.?/i;

export function cmItemType(title: string): CmItemType {
  const t = letters(title.replace(PLAN_PREFIX, ''));
  if (t.startsWith('ANTEPROYECTODELEY')) return 'anteproyecto_ley';
  if (t.startsWith('PROYECTODELEY')) return 'proyecto_ley';
  if (t.startsWith('REALDECRETOLEY')) return 'real_decreto_ley';
  if (t.startsWith('REALDECRETO')) return 'real_decreto';
  if (t.startsWith('ACUERDO')) return 'acuerdo';
  if (t.startsWith('INFORME')) return 'informe';
  return 'otro';
}

/**
 * ¿Parece una norma con rango de ley (o un proyecto de norma) sin que se haya reconocido su tipo? Se mira solo el
 * principio del título. En la duda, sí: vale más una alerta de sobra que una norma perdida.
 */
export function cmLooksLikeNorm(item: Pick<CmItem, 'type' | 'title'>): boolean {
  if (item.type !== 'otro' && item.type !== 'informe') return false;
  const head = letters(item.title.replace(PLAN_PREFIX, '').slice(0, 120));
  // Un número detrás («Real Decreto-ley 6/2024») es la cita de una norma anterior.
  return item.type === 'informe' ? /PROYECTODELEY|DECRETOLEY(?!\d)/.test(head) : /LEY(?!\d)|DECRETO(?!\d)|PROYECTO|REFORMA|PRESUPUESTOSGENERALES/.test(head);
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

/** Dónde empieza el sumario: tras el rótulo «SUMARIO», sea un encabezado o un párrafo, y aunque venga partido. */
function sumarioStart(html: string): number {
  for (const m of html.matchAll(/<(h[1-6]|p)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)) {
    if (m[2]!.length < 500 && letters(htmlText(m[2]!)) === 'SUMARIO') return m.index + m[0].length;
  }
  return -1;
}

/** Apartados que van detrás del sumario. */
const AFTER_SUMARIO = /^(ACUERDOSDEPE|AMPLIACION|ASUNTOSGENERALES|BIOGRAFIA)/;
/**
 * Dónde termina: en el siguiente apartado (<h2>) o al cerrar el artículo. Algunos ministerios llevan <h2> por error (el
 * 22-09-2026, «Hacienda»): no van en mayúsculas y tienen sus asuntos justo detrás; ahí el sumario no ha terminado.
 */
function sumarioEnd(rest: string): number {
  const section = rest.search(/<\/section>/i);
  const limit = section < 0 ? rest.length : section;
  for (const m of rest.matchAll(/<h2(?:\s[^>]*)?>([\s\S]*?)<\/h2>/gi)) {
    if (m.index >= limit) break;
    const text = htmlText(m[1]!);
    if (!text) continue;
    const ministry = !AFTER_SUMARIO.test(letters(text)) && text !== text.toUpperCase()
      && !/^(?:\s|<\/?div[^>]*>)*(?:<h\d|$)/i.test(rest.slice(m.index + m[0].length, limit));
    if (!ministry) return m.index;
  }
  return limit;
}

/** Lee el sumario de una referencia: ministerio y título de cada asunto. */
export function parseCmReference(html: string, url: string): CmReference {
  const date = cmDateFromUrl(url);
  if (!date) throw new ConnectorError('La dirección no es la de una referencia del Consejo de Ministros', 'moncloa', url);
  const start = sumarioStart(html);
  if (start < 0) throw new ConnectorError('La referencia no tiene la sección «SUMARIO»', 'moncloa', url);
  const rest = html.slice(start);
  const sumario = rest.slice(0, sumarioEnd(rest));
  const items: CmItem[] = [];
  let ministry = '';
  // Trozos: un encabezado (ministerio), un asunto de la lista o lo que quede fuera de ella, que también se lee.
  for (const part of sumario.split(/(<h[2-6](?:\s[^>]*)?>[\s\S]*?<\/h[2-6]>)|(?=<\/?(?:li|ul|ol)[\s>])/i)) {
    if (!part) continue;
    if (/^<h[2-6][\s>]/i.test(part)) { ministry = htmlText(part) || ministry; continue; }
    const listed = /^<li[\s>]/i.test(part);
    for (const piece of listed ? [part] : part.split(/<\/?(?:p|div|br)(?:\s[^>]*)?\/?>/i)) {
      const title = htmlText(piece);
      if (!/\p{L}/u.test(title)) continue;
      if (!ministry && listed) throw new ConnectorError('Asunto del sumario sin ministerio', 'moncloa', url);
      items.push({ ministry: ministry || 'Sin ministerio indicado', type: cmItemType(title), title });
    }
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
