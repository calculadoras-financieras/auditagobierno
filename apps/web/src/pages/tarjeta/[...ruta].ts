// Imagen para compartir de cada contenido: /tarjeta/marcador.svg, /tarjeta/partido/pp.svg, /tarjeta/lista/pp-cumplido.svg,
// /tarjeta/promesa/PP-VIV-0001.svg, /tarjeta/tema/vivienda.svg, /tarjeta/dato/<indicador>.svg y /tarjeta/noticia/<id>.svg.
// Con ?f=ancha, formato horizontal. Solo datos ya publicados. El dibujo está en lib/share-card.ts.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { buildCard } from '../../lib/share-data.ts';

export const GET: APIRoute = async ({ params, url }) => {
  const svg = await buildCard(env.DB, params.ruta ?? '', url.searchParams.get('f') === 'ancha' ? 'ancha' : 'cuadrada', url.host);
  if (!svg) return new Response('Imagen no encontrada', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  return new Response(svg, { headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'public, max-age=300', 'x-robots-tag': 'noindex' } });
};
