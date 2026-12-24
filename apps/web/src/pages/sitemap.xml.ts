// Mapa del sitio para los buscadores: solo en la web pública de producción (fuera de ella, 404).
// Incluye las páginas generales, cada compromiso publicado y cada indicador publicado.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { isPublicSite } from '../lib/site.ts';

const STATIC = ['/', '/compromisos', '/partidos', '/temas', '/noticias', '/comparador', '/indicadores', '/metodologia', '/fuentes', '/correcciones', '/datos', '/buzon', '/preguntas-frecuentes', '/prensa', '/aviso-legal', '/privacidad'];
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const GET: APIRoute = async ({ url }) => {
  if (!isPublicSite()) return new Response('No encontrado', { status: 404 });
  const [c, i, p, t] = await env.DB.batch([
    env.DB.prepare('SELECT public_code FROM v_public_commitments ORDER BY public_code'),
    env.DB.prepare('SELECT id FROM v_public_indicators ORDER BY id'),
    env.DB.prepare('SELECT DISTINCT lower(acronym) AS id FROM v_public_commitment_parties ORDER BY 1'),
    env.DB.prepare('SELECT DISTINCT category_id AS id FROM v_public_commitments ORDER BY 1'),
  ]);
  const paths = [
    ...STATIC,
    ...((c?.results ?? []) as { public_code: string }[]).map((r) => `/compromisos/${r.public_code}`),
    ...((p?.results ?? []) as { id: string }[]).map((r) => `/partidos/${r.id}`),
    ...((t?.results ?? []) as { id: string }[]).map((r) => `/temas/${r.id}`),
    ...((i?.results ?? []) as { id: string }[]).map((r) => `/indicadores/${r.id}`),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${esc(url.origin + p)}</loc></url>`).join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
};
