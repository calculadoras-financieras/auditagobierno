// Canal de novedades (RSS 2.0) para periodistas, verificadores y cualquiera que quiera seguir la web sin redes sociales
// ni dar ningún dato personal. Solo contenido ya publicado (vistas públicas): evaluaciones aprobadas, correcciones,
// estadísticas nuevas e hitos de la legislatura. Sin las 438 promesas iniciales, que inundarían el canal.
import { EVALUATION_STATUS_INFO, type EvaluationStatus } from '@ag/core';
import { EVENT_LABEL } from './legislature.ts';

export interface FeedItem {
  title: string;
  path: string; // ruta dentro de la web
  date: string; // ISO
  description: string;
  guid: string;
}

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cut = (s: string, n = 400) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export function renderFeed(origin: string, items: FeedItem[], now: Date): string {
  const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 50);
  const entries = sorted.map((i) => `    <item>
      <title>${xml(i.title)}</title>
      <link>${xml(origin + i.path)}</link>
      <guid isPermaLink="false">${xml(i.guid)}</guid>
      <pubDate>${new Date(i.date).toUTCString()}</pubDate>
      <description>${xml(cut(i.description))}</description>
    </item>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Revisando Promesas · Novedades</title>
    <link>${xml(origin)}/</link>
    <description>Evaluaciones de promesas, correcciones, estadísticas nuevas e hitos de la legislatura. Iniciativa independiente y no gubernamental.</description>
    <language>es-es</language>
    <lastBuildDate>${now.toUTCString()}</lastBuildDate>
${entries.join('\n')}
  </channel>
</rss>
`;
}

export async function loadFeedItems(db: D1Database): Promise<FeedItem[]> {
  const [ev, co, ind, hit, news] = await db.batch([
    db.prepare(`SELECT e.id, c.public_code, e.status, e.justification, e.approved_at
                  FROM v_public_evaluations e JOIN v_public_commitments c ON c.id = e.commitment_id
                 ORDER BY e.approved_at DESC LIMIT 50`),
    db.prepare(`SELECT id, public_code, corrected_at, reason FROM v_public_corrections ORDER BY corrected_at DESC LIMIT 50`),
    db.prepare(`SELECT id, name, organism, published_at FROM v_public_indicators ORDER BY published_at DESC LIMIT 50`),
    db.prepare(`SELECT id, kind, event_date, status, description, approved_at FROM v_public_legislature_events ORDER BY approved_at DESC LIMIT 20`),
    db.prepare(`SELECT id, headline, source_name, source_url, public_code, approved_at FROM v_public_news ORDER BY approved_at DESC LIMIT 30`),
  ]);
  const rows = <T,>(r: unknown) => ((r as { results?: T[] })?.results ?? []);
  const items: FeedItem[] = [];
  for (const r of rows<{ id: string; public_code: string; status: EvaluationStatus; justification: string; approved_at: string }>(ev)) {
    items.push({
      title: `${r.public_code}: ${EVALUATION_STATUS_INFO[r.status]?.label ?? r.status}`,
      path: `/compromisos/${r.public_code}`, date: r.approved_at, description: r.justification, guid: `evaluacion-${r.id}`,
    });
  }
  for (const r of rows<{ id: string; public_code: string | null; corrected_at: string; reason: string }>(co)) {
    items.push({
      title: `Corrección${r.public_code ? ` en ${r.public_code}` : ''}`,
      path: r.public_code ? `/compromisos/${r.public_code}` : '/correcciones', date: r.corrected_at, description: r.reason, guid: `correccion-${r.id}`,
    });
  }
  for (const r of rows<{ id: string; name: string; organism: string; published_at: string }>(ind)) {
    items.push({
      title: `Nueva estadística: ${r.name}`, path: `/indicadores/${r.id}`, date: r.published_at,
      description: `Estadística oficial (${r.organism}) añadida a la web, con su fuente y su histórico.`, guid: `estadistica-${r.id}`,
    });
  }
  for (const r of rows<{ id: string; kind: keyof typeof EVENT_LABEL; event_date: string; status: string; description: string; approved_at: string }>(hit)) {
    items.push({
      title: `${EVENT_LABEL[r.kind] ?? r.kind}${r.status === 'previsto' ? ' (prevista)' : ''}: ${r.event_date.split('-').reverse().join('-')}`,
      path: '/', date: r.approved_at, description: r.description, guid: `hito-${r.id}`,
    });
  }
  for (const r of rows<{ id: string; headline: string; source_name: string; source_url: string; public_code: string | null; approved_at: string }>(news)) {
    items.push({ title: r.headline, path: r.public_code ? `/compromisos/${r.public_code}` : '/noticias', date: r.approved_at, description: `Fuente: ${r.source_name} (${r.source_url}).`, guid: `noticia-${r.id}` });
  }
  return items;
}
