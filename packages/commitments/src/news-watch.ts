// Noticias de la portada: reúne lo encontrado cada día. Lo claro (fuente oficial, solo hechos) se publica solo (M-040);
// lo dudoso (prensa, o titulares con opinión) queda PENDIENTE para que una persona decida.
//  · Canales RSS (packages/connectors/src/news.ts), con un filtro de reglas fijas.
//  · Nombramientos y ceses que ya detecta la vigilancia del BOE (boe_alerts).
//  · Ficheros data/noticias/*.json preparados a mano o por el asistente, siempre con su fuente.
import { z } from 'zod';
import { newsTopic, type FeedEntry, type NewsFeed } from '@ag/connectors';
import { sqlValue } from '@ag/indicators/sql';
import type { Db } from '@ag/indicators';

export const NewsDraft = z.strictObject({
  seccion: z.enum(['promesa', 'gobierno']),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  titular: z.string().min(10).max(200),
  medio: z.string().min(2).max(80),
  url: z.string().startsWith('https://').max(1000),
  tipo_fuente: z.enum(['oficial', 'prensa']),
  titular_original: z.string().nullable().default(null),
  compromiso: z.string().regex(/^(PP|VOX|PPVOX|COAL|GOB)-[A-Z]{3}-\d{4}$/).nullable().default(null),
}).refine((n) => n.seccion === 'gobierno' || n.compromiso !== null, 'Una noticia de promesa necesita el código de la promesa');
export type NewsDraft = z.infer<typeof NewsDraft>;

export function insertNewsSql(n: NewsDraft, detectedBy: 'regla' | 'asistente' | 'persona', id: string = crypto.randomUUID()): string {
  return `INSERT OR IGNORE INTO news_items (id, section, news_date, headline, source_name, source_url, source_kind, original_title, commitment_id, detected_by) VALUES (${[
    id, n.seccion, n.fecha, n.titular, n.medio, n.url, n.tipo_fuente, n.titular_original, n.compromiso?.toLowerCase() ?? null, detectedBy,
  ].map(sqlValue).join(', ')});`;
}

const clip = (s: string, n = 200) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** Entradas de un canal que afectan a la plataforma y son recientes. */
export function draftsFromFeed(feed: NewsFeed, entries: FeedEntry[], since: string): NewsDraft[] {
  return entries
    .filter((e) => e.date >= since && e.title.length >= 10 && newsTopic(e.title) !== null)
    .map((e) => ({ seccion: 'gobierno', fecha: e.date, titular: clip(e.title), medio: feed.name, url: e.url, tipo_fuente: feed.kind, titular_original: e.title.slice(0, 500), compromiso: null }));
}

/** Nombramientos detectados en el BOE en los últimos días. */
export async function draftsFromBoe(db: Db, since: string): Promise<NewsDraft[]> {
  const rows = await db.query<{ title: string; url_html: string | null; publication_date: string }>(
    `SELECT title, url_html, publication_date FROM boe_alerts WHERE rule IN ('nombramiento_presidente', 'nombramiento_ministro') AND publication_date >= ${sqlValue(since)}`);
  return rows.filter((r) => r.url_html?.startsWith('https://')).map((r) => ({
    seccion: 'gobierno', fecha: r.publication_date, titular: clip(r.title), medio: 'BOE', url: r.url_html!, tipo_fuente: 'oficial', titular_original: r.title.slice(0, 500), compromiso: null,
  }));
}

/** Palabras y signos que convierten un titular oficial en una valoración o una declaración: eso ya es duda. */
const OPINION = /[«»"“”¿?¡!:]|\b(destaca|defiende|celebra|reivindica|asegura|afirma|subraya|apuesta|garantiza|reitera|impulsa|refuerza|hist[oó]ric|r[eé]cord)/i;

/** M-040: claro = hecho sobre el Gobierno, de una fuente oficial y sin nada que interpretar. Ante la duda, no. */
export function isClearFact(n: NewsDraft): boolean {
  // Los títulos del BOE son el nombre legal de la norma: no llevan valoraciones.
  return n.seccion === 'gobierno' && n.tipo_fuente === 'oficial' && (n.medio === 'BOE' || !OPINION.test(n.titular));
}

/** Publica un borrador que siga pendiente, firmado por el usuario del sistema y anotado en el registro. */
export function autoPublishSql(n: NewsDraft, note: string): string[] {
  const where = `source_url = ${sqlValue(n.url)} AND IFNULL(commitment_id, '') = ${sqlValue(n.compromiso?.toLowerCase() ?? '')} AND status = 'pendiente'`;
  return [
    `INSERT INTO audit_log (actor, action, entity, entity_id, note) SELECT 'u-automatico', 'publicar_noticia', 'news_items', id, ${sqlValue(note)} FROM news_items WHERE ${where};`,
    `UPDATE news_items SET status = 'publicada', approved_by = 'u-automatico', approved_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), decision_note = ${sqlValue(note)} WHERE ${where};`,
  ];
}

export async function saveDrafts(
  db: Db, drafts: NewsDraft[], by: 'regla' | 'asistente' | 'persona', publish: (n: NewsDraft) => boolean = isClearFact,
): Promise<{ added: number; published: number; pending: number }> {
  const count = async (where = '1') => (await db.query<{ n: number }>(`SELECT COUNT(*) AS n FROM news_items WHERE ${where}`))[0]?.n ?? 0;
  const before = await count();
  const publishedBefore = await count(`status = 'publicada'`);
  if (drafts.length) {
    await db.exec([
      ...drafts.map((d) => insertNewsSql(d, by)),
      ...drafts.filter(publish).flatMap((d) => autoPublishSql(d, 'Publicada automáticamente: dato claro (M-040)')),
    ]);
  }
  return {
    added: (await count()) - before,
    published: (await count(`status = 'publicada'`)) - publishedBefore,
    pending: await count(`status = 'pendiente'`),
  };
}
