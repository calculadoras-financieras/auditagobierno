// Protege todo /admin: identificación (Cloudflare Access) y usuario activo en la base de datos.
import { defineMiddleware } from 'astro:middleware';
import { env } from 'cloudflare:workers';
import { authenticate } from './lib/admin-auth.ts';
import { cacheCopy, edgeCache, isCacheableRequest, isCacheableResponse } from './lib/page-cache.ts';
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
  if (!(path === '/admin' || path.startsWith('/admin/'))) {
    // Páginas públicas: caché en el borde (lib/page-cache.ts). En desarrollo, nunca (se verían cambios con retraso).
    const cache = import.meta.env.DEV ? null : edgeCache();
    const cacheable = cache !== null && isCacheableRequest(context.request.method, path);
    if (cacheable) {
      const hit = await cache.match(context.request);
      if (hit) {
        const out = new Response(hit.body, hit);
        out.headers.set('x-ag-cache', 'hit');
        return out;
      }
    }
    const res = secure(await next());
    if (cacheable && isCacheableResponse(res)) {
      const put = cache.put(context.request, cacheCopy(res)).catch(() => undefined);
      const ctx = (context.locals as { cfContext?: { waitUntil?: (p: Promise<unknown>) => void } }).cfContext;
      if (ctx?.waitUntil) ctx.waitUntil(put);
      else await put;
    }
    return res;
  }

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
