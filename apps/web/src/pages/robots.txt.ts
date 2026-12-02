// robots.txt según el entorno (lib/site.ts): bloquea todo salvo en la web pública de producción.
import type { APIRoute } from 'astro';
import { robotsTxt, siteStage } from '../lib/site.ts';

export const GET: APIRoute = ({ url }) =>
  new Response(robotsTxt(siteStage(), url.origin), { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
