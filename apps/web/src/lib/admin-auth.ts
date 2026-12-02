// Autenticación y autorización del panel /admin.
// 1) Cloudflare Access protege /admin en el borde (inicio de sesión por correo).
// 2) La web vuelve a verificar el token de Access (firma, AUD, caducidad).
// 3) El correo debe corresponder a un usuario ACTIVO de la tabla `users`; su rol decide qué puede hacer.
// Si Access no está configurado, el panel no se abre (nunca hay acceso sin identificación).
import { verifyAccessJwt, type AccessConfig } from './access.ts';

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'revisor' | 'editor' | 'admin';
}

export type AuthResult =
  | { ok: true; user: AdminUser }
  | { ok: false; status: 401 | 403 | 503; message: string };

export interface AuthEnv {
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  /** Solo en desarrollo local (`astro dev`): correo con el que se simula el inicio de sesión. */
  ADMIN_DEV_EMAIL?: string;
}

export async function authenticate(
  request: Request,
  db: D1Database,
  env: AuthEnv,
  opts: { isDev: boolean; fetchImpl?: typeof fetch; now?: number },
): Promise<AuthResult> {
  let email: string;
  const host = new URL(request.url).hostname;
  if (opts.isDev && env.ADMIN_DEV_EMAIL && (host === 'localhost' || host === '127.0.0.1')) {
    email = env.ADMIN_DEV_EMAIL.toLowerCase();
  } else {
    if (!env.CF_ACCESS_TEAM_DOMAIN || !env.CF_ACCESS_AUD) {
      return { ok: false, status: 503, message: 'El panel aún no está configurado (falta Cloudflare Access).' };
    }
    const token = request.headers.get('cf-access-jwt-assertion');
    if (!token) return { ok: false, status: 401, message: 'Hace falta iniciar sesión a través de Cloudflare Access.' };
    try {
      const cfg: AccessConfig = { teamDomain: env.CF_ACCESS_TEAM_DOMAIN, aud: env.CF_ACCESS_AUD };
      email = (await verifyAccessJwt(token, cfg, { ...(opts.fetchImpl ? { fetchImpl: opts.fetchImpl } : {}), ...(opts.now ? { now: opts.now } : {}) })).email;
    } catch (e) {
      return { ok: false, status: 401, message: `Identificación no válida: ${(e as Error).message}` };
    }
  }
  const user = await db
    .prepare('SELECT id, email, name, role FROM users WHERE lower(email) = ? AND active = 1')
    .bind(email)
    .first<AdminUser>();
  if (!user) return { ok: false, status: 403, message: `El correo ${email} no tiene acceso al panel.` };
  return { ok: true, user };
}

export const canApprove = (u: AdminUser) => u.role === 'editor' || u.role === 'admin';
export const isAdmin = (u: AdminUser) => u.role === 'admin';

/** Protección CSRF para formularios: la petición debe venir de la propia web. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  const self = new URL(request.url).origin;
  if (origin) return origin === self;
  const referer = request.headers.get('referer');
  if (referer === null) return false;
  try {
    return new URL(referer).origin === self;
  } catch {
    return false; // cabecera mal formada: se rechaza en vez de provocar un error 500
  }
}
