// Descargas de datos abiertos: /datos/<conjunto>.csv y /datos/<conjunto>.json (RNF-6). Solo lectura de vistas públicas.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { datasetById, toCsv, toJson } from '../../lib/export.ts';

export const GET: APIRoute = async ({ params, url }) => {
  const m = /^([a-z]+)\.(csv|json)$/.exec(params.archivo ?? '');
  const d = m ? datasetById(m[1]!) : undefined;
  if (!m || !d) return new Response('Conjunto de datos no encontrado', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const site = url.origin;
  try {
    const rows = await d.load(env.DB, site);
    const csv = m[2] === 'csv';
    const body = csv ? toCsv(d.columns, rows) : toJson(d, rows, new Date().toISOString(), site);
    return new Response(body, {
      headers: {
        'content-type': csv ? 'text/csv; charset=utf-8' : 'application/json; charset=utf-8',
        'content-disposition': `${csv ? 'attachment' : 'inline'}; filename="revisando-promesas-${d.id}.${m[2]}"`,
        'cache-control': 'public, max-age=3600',
        'access-control-allow-origin': '*',
        'x-content-type-options': 'nosniff',
      },
    });
  } catch (e) {
    console.error('datos', d.id, e);
    return new Response('No se han podido generar los datos. Inténtelo más tarde.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
};
