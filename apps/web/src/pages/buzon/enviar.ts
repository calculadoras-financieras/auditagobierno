// Recibe el formulario del buzón ciudadano (POST). Comprueba origen, antispam (Turnstile), límite de envíos y datos.
// Nunca publica nada: la sugerencia queda «nueva» para que la revise una persona en el panel.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { sameOrigin } from '../../lib/admin-auth.ts';
import { connectionHash, MAX_PER_DAY, saveSuggestion, sentToday, validateSuggestion, verifyTurnstile } from '../../lib/suggestions.ts';

const back = (code: string) => new Response(null, { status: 303, headers: { location: `/buzon?${code}#formulario` } });

export const POST: APIRoute = async ({ request }) => {
  const vars = env as unknown as Record<string, string | undefined>;
  const secret = vars['TURNSTILE_SECRET'];
  if (!secret || !vars['TURNSTILE_SITE_KEY']) return back('error=no_disponible');
  if (!sameOrigin(request)) return new Response('Origen no permitido', { status: 403 });
  // Sin tamaño declarado (envío por partes) o demasiado grande: se rechaza antes de leer nada.
  const len = Number(request.headers.get('content-length') ?? Number.NaN);
  if (!(len > 0 && len <= 20_000)) return back('error=datos');

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return back('error=datos'); // formulario mal formado
  }
  const get = (k: string) => String(form.get(k) ?? '').slice(0, 4000);
  const ip = request.headers.get('cf-connecting-ip');
  if (!(await verifyTurnstile(get('cf-turnstile-response'), secret, ip, fetch, new URL(request.url).hostname))) return back('error=humano');

  const v = validateSuggestion(get);
  if (!v.ok) return back(`error=datos&motivo=${v.code}`);
  const hash = await connectionHash(ip ?? 'sin-ip', secret, new Date().toISOString().slice(0, 10));
  if ((await sentToday(env.DB, hash)) >= MAX_PER_DAY) return back('error=limite');
  try {
    await saveSuggestion(env.DB, v.data, hash);
  } catch (e) {
    console.error('buzon', e);
    return back('error=fallo');
  }
  return back('enviado=1');
};

export const GET: APIRoute = () => new Response(null, { status: 303, headers: { location: '/buzon' } });
