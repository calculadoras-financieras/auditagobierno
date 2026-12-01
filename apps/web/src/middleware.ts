// Protege todo /admin: identificación (Cloudflare Access) y usuario activo en la base de datos.
import { defineMiddleware } from 'astro:middleware';
import { env } from 'cloudflare:workers';
import { authenticate } from './lib/admin-auth.ts';
import { applySecurityHeaders } from './lib/security-headers.ts';

function secure(res: Response): Response {
  try {
    applySecurityHeaders(res.headers);
    return res;
  } catch {
    // Algunas respuestas (p. ej. redirecciones) tienen cabeceras inmutables: se copian en una respuesta nueva.
    const out = new Response(res.body, res);
    applySecurityHeaders(out.headers);
    return out;
  }
}

export const onRequest = defineMiddleware(async (context, next) => {
  const path = context.url.pathname;
  if (!(path === '/admin' || path.startsWith('/admin/'))) return secure(await next());

  const result = await authenticate(context.request, env.DB, env as unknown as Record<string, string>, { isDev: import.meta.env.DEV });
  if (!result.ok) {
    return secure(new Response(result.message, {
      status: result.status,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
    }));
  }
  context.locals.adminUser = result.user;
  const res = await next();
  res.headers.set('cache-control', 'no-store');
  res.headers.set('x-robots-tag', 'noindex');
  return secure(res);
});
