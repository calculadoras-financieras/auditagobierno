// Canales de noticias (RSS) para el apartado diario de la portada. Solo se leen titular, enlace y fecha del canal que el
// propio medio publica para eso; nunca el cuerpo de la noticia. Lo que se publica es un titular propio con enlace al medio.
import { fetchText, type FetchOptions } from './http.ts';
import { htmlText } from './moncloa.ts';
import { ConnectorError } from './types.ts';

export interface NewsFeed { id: string; name: string; url: string; host: string; kind: 'oficial' | 'prensa'; robots: string }
/** Canales comprobados el 23-12-2026 (sin bloqueo a programas y permitidos por su robots.txt). */
export const NEWS_FEEDS: NewsFeed[] = [
  { id: 'moncloa', name: 'La Moncloa', url: 'https://www.lamoncloa.gob.es/Paginas/rss.aspx', host: 'www.lamoncloa.gob.es', kind: 'oficial', robots: 'https://www.lamoncloa.gob.es/robots.txt' },
  { id: 'europapress', name: 'Europa Press', url: 'https://www.europapress.es/rss/rss.aspx?ch=00066', host: 'www.europapress.es', kind: 'prensa', robots: 'https://www.europapress.es/robots.txt' },
];

export interface FeedEntry { title: string; description: string; url: string; date: string }

const unwrap = (s: string) => htmlText(s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'));
const tag = (xml: string, name: string) => new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i').exec(xml)?.[1] ?? '';
const madridDay = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);

/** Lee un canal RSS 2.0. Descarta entradas sin fecha, sin enlace https o que apunten a otra web. */
export function parseNewsFeed(xml: string, feed: NewsFeed): FeedEntry[] {
  if (!/<rss[\s>]/i.test(xml)) throw new ConnectorError('La respuesta no es un canal RSS', feed.id, feed.url);
  const out: FeedEntry[] = [];
  for (const m of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)) {
    const it = m[1]!;
    const title = unwrap(tag(it, 'title'));
    const at = new Date(unwrap(tag(it, 'pubDate')));
    let url: URL;
    try { url = new URL(unwrap(tag(it, 'link'))); } catch { continue; }
    if (!title || Number.isNaN(at.getTime()) || url.protocol !== 'https:' || url.hostname !== feed.host) continue;
    url.search = '';
    url.hash = '';
    out.push({ title, description: unwrap(unwrap(tag(it, 'description'))).slice(0, 600), url: url.toString(), date: madridDay(at) });
  }
  return out;
}

// ── Qué interesa ── Reglas fijas y públicas (sin inteligencia artificial), iguales para todos los partidos.
// Interesa: quién gobierna y qué se aprueba. No interesa: cruces de reproches, encuestas, tribunales ni sueldos.
const TOPICS: [string, RegExp][] = [
  ['investidura', /\binvestidura\b|ronda de consultas|\bcandidat[oa] a la presidencia del Gobierno\b/i],
  ['nombramientos', /\b(nombra\w*|designa\w*|cesa|cese|dimite|dimisi[oó]n|destitu\w+|sustituy\w+|relev\w+|toma\w* posesi[oó]n|jura\w* el cargo|promete\w* el cargo)\b.*\b(ministr\w+|vicepresident\w+|president\w+ del Gobierno|portavo\w+|secretari\w+ de Estado)\b|\b(ministr\w+|vicepresident\w+|portavo\w+)\b.*\b(nombrad\w+|designad\w+|cesad\w+|dimite|dimisi[oó]n|destituid\w+|sustituid\w+)\b/i],
  ['composición del Gobierno', /\b(nuevo|futuro) (Gobierno|Ejecutivo|Consejo de Ministros)\b|\bGobierno de coalici[oó]n\b|\bacuerdo de Gobierno\b|\b(nuevos|futuros) ministros\b/i],
  ['Cortes', /\b(president\w+|vicepresident\w+|Mesa) del (Congreso|Senado)\b|\bconstituci[oó]n de las Cortes\b|\bportavo\w+ (en el|del) (Congreso|Senado)\b/i],
  ['aprobaciones', /\b(aprueba|aprobado|aprobada|convalida|tumba|rechaza|deroga|derogad\w+|prorroga|remite al Congreso)\b.*\b(ley|decreto|decreto-ley|Presupuestos|reforma|plan|proyecto|anteproyecto)\b|\bConsejo de Ministros\b|\bPresupuestos Generales\b/i],
  ['continuidad del Gobierno', /\bmoci[oó]n de censura\b|\bcuesti[oó]n de confianza\b|\bdisoluci[oó]n de las Cortes\b|\badelanto electoral\b/i],
];
const NOISE = /\b(acusa\w*|critica\w*|reprocha\w*|carga contra|ataca\w*|arremete\w*|tilda\w*|insult\w+|ironiza\w*|se burla|exige\w* explicaciones|encuesta|sondeo|intenci[oó]n de voto|cobrar\w*|sueldo|juez|jueza|fiscal\w*|imputad\w+|tribunal|juicio|alcald\w+|auton[oó]mic\w+|Generalitat|Ayuntamiento)\b/i;

/** Tema de una noticia, o null si no afecta a la plataforma. */
export function newsTopic(title: string): string | null {
  if (NOISE.test(title)) return null;
  return TOPICS.find(([, re]) => re.test(title))?.[0] ?? null;
}

export async function fetchNewsFeed(feed: NewsFeed, opts: FetchOptions = {}): Promise<FeedEntry[]> {
  const r = await fetchText(feed.id, feed.url, { accept: 'application/rss+xml, application/xml, text/xml', ...opts });
  if (r.status !== 200) throw new ConnectorError(`HTTP ${r.status}`, feed.id, feed.url, r.status);
  return parseNewsFeed(r.text, feed);
}
