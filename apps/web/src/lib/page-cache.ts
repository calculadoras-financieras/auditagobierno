// Caché de las páginas públicas en el borde de Cloudflare (plan de lanzamiento, T1).
// Motivo (medido en la web de pruebas el 02-12-2026): algunas consultas de las páginas de estadísticas leen entre 8.000 y
// 14.000 filas, y el plan gratuito de D1 permite 5 millones de filas leídas al día. Con la caché, cada página se calcula
// como mucho una vez cada PAGE_CACHE_SECONDS en cada centro de datos, aunque la vean miles de personas.
// Precio: lo aprobado en el panel tarda hasta 5 minutos en verse en la web pública.
// No se guarda nunca: el panel, el buzón (formulario), peticiones que no sean GET, respuestas con error ni con cookies.
// En workers.dev la caché de Cloudflare no existe: allí todo funciona igual, solo que sin caché.

export const PAGE_CACHE_SECONDS = 300;

const NEVER = [/^\/admin(\/|$)/, /^\/buzon(\/|$)/];

export function isCacheableRequest(method: string, path: string): boolean {
  if (method !== 'GET') return false;
  return !NEVER.some((re) => re.test(path));
}

export function isCacheableResponse(res: Response): boolean {
  if (res.status !== 200) return false;
  if (res.headers.has('set-cookie')) return false;
  const cc = res.headers.get('cache-control') ?? '';
  return !/no-store|private/.test(cc);
}

/** Copia que se guarda en la caché (y que verán quienes lleguen después): con su tiempo máximo de validez. */
export function cacheCopy(res: Response): Response {
  const copy = new Response(res.clone().body, res);
  if (!copy.headers.has('cache-control')) copy.headers.set('cache-control', `public, max-age=${PAGE_CACHE_SECONDS}`);
  return copy;
}

/** Caché por defecto de Cloudflare, si existe en este entorno. */
export function edgeCache(): Cache | null {
  const c = (globalThis as unknown as { caches?: { default?: Cache } }).caches;
  return c?.default ?? null;
}
