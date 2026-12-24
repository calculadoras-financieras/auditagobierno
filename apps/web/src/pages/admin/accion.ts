// Recibe los formularios del panel (POST), comprueba el origen y ejecuta la acción.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { sameOrigin } from '../../lib/admin-auth.ts';
import { performAction } from '../../lib/admin-actions.ts';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const user = locals.adminUser;
  if (!user) return new Response('No autorizado', { status: 401 });
  if (!sameOrigin(request)) return new Response('Origen no permitido', { status: 403 });
  const form = await request.formData();
  const get = (k: string) => String(form.get(k) ?? '').slice(0, 2000);
  const extra: Record<string, string> = {};
  for (const k of ['email', 'nombre', 'rol', 'compromiso', 'estado', 'campo', 'valor', 'codigos', 'tipo', 'fecha', 'descripcion', 'fuente_titulo', 'fuente_url', 'fuente_ref', 'titular']) extra[k] = get(k);
  const result = await performAction(env.DB, user, { accion: get('accion'), objetivo: get('objetivo'), nota: get('nota'), extra });
  const back = get('volver');
  // Se vuelve a la misma página, con sus filtros y su ancla (solo rutas internas del panel).
  const url = new URL(back.startsWith('/admin') && !back.startsWith('//') ? back : '/admin', 'https://panel.invalid');
  url.searchParams.delete('ok');
  url.searchParams.delete('error');
  url.searchParams.set(result.ok ? 'ok' : 'error', result.message);
  return redirect(`${url.pathname}${url.search}${url.hash}`, 303);
};

export const GET: APIRoute = () => new Response('Método no permitido', { status: 405 });
