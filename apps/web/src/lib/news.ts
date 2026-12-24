// Noticias de la portada (0025): solo las publicadas por una persona. Dos apartados: avances en promesas y Gobierno.
import { addDays } from './legislature.ts';

export interface NewsItem {
  id: string; section: 'promesa' | 'gobierno'; news_date: string; headline: string; source_name: string; source_url: string;
  source_kind: 'oficial' | 'prensa'; approved_at: string; public_code: string | null; commitment_text: string | null; category_id: string | null;
}
export const SECTION_LABEL = { promesa: 'Avance en una promesa', gobierno: 'Noticias del Gobierno' } as const;

export async function loadNews(db: D1Database, limit = 60): Promise<NewsItem[]> {
  const { results } = await db.prepare('SELECT * FROM v_public_news ORDER BY news_date DESC, approved_at DESC, id LIMIT ?').bind(limit).all<NewsItem>();
  return results;
}
export const getNews = (db: D1Database, id: string) => db.prepare('SELECT * FROM v_public_news WHERE id = ?').bind(id).first<NewsItem>();

/** Lo que cabe en la portada: avances de los últimos 7 días (si no hay, el apartado no sale) y las noticias más recientes. */
export function frontNews(items: NewsItem[], today: string, max = 4): { progress: NewsItem[]; government: NewsItem[] } {
  const week = addDays(today, -7);
  const month = addDays(today, -30);
  return {
    progress: items.filter((n) => n.section === 'promesa' && n.news_date >= week && n.news_date <= today).slice(0, max),
    government: items.filter((n) => n.section === 'gobierno' && n.news_date >= month && n.news_date <= today).slice(0, max),
  };
}
/** «Hoy», «Ayer» o la fecha. */
export function newsDay(date: string, today: string): string {
  if (date === today) return 'Hoy';
  if (date === addDays(today, -1)) return 'Ayer';
  return date.split('-').reverse().join('-');
}
