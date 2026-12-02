// Canal RSS de novedades (lib/feed.ts). Solo lectura de vistas públicas.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { loadFeedItems, renderFeed } from '../lib/feed.ts';

export const GET: APIRoute = async ({ url }) => {
  try {
    const body = renderFeed(url.origin, await loadFeedItems(env.DB), new Date());
    return new Response(body, { headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=900' } });
  } catch (e) {
    console.error('novedades', e);
    return new Response('No se han podido generar las novedades. Inténtelo más tarde.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
};
