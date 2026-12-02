// Cómo avisar de un fallo de seguridad (RFC 9116). Contenido en lib/security-txt.ts.
import type { APIRoute } from 'astro';
import { securityTxt } from '../../lib/security-txt.ts';

export const GET: APIRoute = ({ url }) =>
  new Response(securityTxt(url.origin), { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
