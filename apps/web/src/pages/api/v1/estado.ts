// API pública de solo lectura: estado de la auditoría.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { getAuditStatus } from '../../../lib/status.ts';

export const GET: APIRoute = async () => {
  const status = await getAuditStatus(env.DB);
  return new Response(JSON.stringify(status, null, 2), {
    status: status.database === 'ok' ? 200 : 503,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=300',
    },
  });
};
