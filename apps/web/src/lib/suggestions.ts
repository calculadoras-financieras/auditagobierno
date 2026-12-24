// Fase 15 — Buzón ciudadano (decisión M-023): sugerencias con fuente recomendada, correo OPCIONAL, protección antispam
// (Cloudflare Turnstile + límite de envíos) y borrado de los datos personales a los 180 días. Nada se publica solo:
// cada sugerencia la revisa una persona en el panel.

export const SUGGESTION_KINDS: Record<string, string> = {
  nueva_promesa: 'Una promesa que falta',
  nueva_declaracion: 'Otra declaración de una promesa ya registrada',
  documento: 'Un documento o vídeo como fuente',
  correccion: 'Un error que hay que corregir',
  otro: 'Otra cosa',
};

export const MAX_PER_DAY = 5;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

export interface SuggestionInput {
  kind: string;
  body: string;
  sourceUrl: string | null;
  email: string | null;
}

/**
 * Motivos de rechazo del formulario. En la dirección de la página solo viaja la CLAVE («motivo=corto»), nunca el texto:
 * si viajara el texto, cualquiera podría fabricar un enlace que mostrase un mensaje falso dentro de nuestra web.
 */
export const VALIDATION_ERRORS: Record<string, string> = {
  rechazado: 'No se ha podido enviar.',
  tipo: 'Elija qué quiere enviarnos.',
  corto: 'Explíquelo un poco más (al menos 20 caracteres).',
  largo: 'El texto es demasiado largo (máximo 3.000 caracteres).',
  fuente: 'El enlace a la fuente no es válido (debe empezar por https://).',
  correo: 'El correo no es válido.',
  acepto: 'Para dejar su correo debe aceptar que lo usemos solo para responderle.',
};
const fail = (code: string) => ({ ok: false as const, code, message: VALIDATION_ERRORS[code]! });

/** Valida el formulario. Devuelve los datos limpios o el motivo, en lenguaje claro. */
export function validateSuggestion(form: (k: string) => string): { ok: true; data: SuggestionInput } | { ok: false; code: string; message: string } {
  // Campo trampa: invisible para las personas; si viene relleno, es un programa automático.
  if (form('web').trim() !== '') return fail('rechazado');
  const kind = form('tipo');
  if (!SUGGESTION_KINDS[kind]) return fail('tipo');
  const body = form('texto').trim().replace(/\r\n/g, '\n');
  if (body.length < 20) return fail('corto');
  if (body.length > 3000) return fail('largo');
  const rawUrl = form('fuente').trim();
  let sourceUrl: string | null = null;
  if (rawUrl) {
    try {
      const u = new URL(rawUrl);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('protocolo');
      sourceUrl = u.toString().slice(0, 2000);
    } catch {
      return fail('fuente');
    }
  }
  const email = form('correo').trim().toLowerCase();
  if (email) {
    if (!EMAIL.test(email) || email.length > 254) return fail('correo');
    if (form('acepto') !== 'si') return fail('acepto');
  }
  return { ok: true, data: { kind, body, sourceUrl, email: email || null } };
}

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

/**
 * Huella de la conexión para limitar envíos: SHA-256 de (secreto + día + IP). Con el secreto y el día no se puede
 * recuperar la IP ni relacionar envíos de días distintos. Se borra con el resto de datos personales.
 */
export async function connectionHash(ip: string, secret: string, day: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${secret}|${day}|${ip}`)));
}

/** Comprueba con Cloudflare que quien envía es una persona (Turnstile). */
export async function verifyTurnstile(
  token: string,
  secret: string,
  ip: string | null,
  fetchImpl: typeof fetch = fetch,
  expectedHostname?: string,
): Promise<boolean> {
  if (!token || token.length > 2048) return false;
  const body = new URLSearchParams({ secret, response: token, ...(ip ? { remoteip: ip } : {}) });
  try {
    const res = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const json = (await res.json()) as { success?: boolean; hostname?: string };
    if (json.success !== true) return false;
    // Recomendación de Cloudflare: el desafío debe haberse resuelto en esta misma web, no en otra que use la misma clave.
    // Las claves de prueba (solo en local) devuelven «example.com»: allí no se exige.
    if (expectedHostname && json.hostname && json.hostname !== 'example.com' && json.hostname !== expectedHostname) return false;
    return true;
  } catch {
    return false;
  }
}

export async function sentToday(db: D1Database, hash: string): Promise<number> {
  const r = await db
    .prepare(`SELECT COUNT(*) AS n FROM suggestions WHERE ip_hash = ? AND created_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 day')`)
    .bind(hash)
    .first<{ n: number }>();
  return r?.n ?? 0;
}

/** Guarda la sugerencia con su plazo de borrado (ajuste «sugerencias_dias_conservacion», 180 días por defecto). */
export async function saveSuggestion(db: D1Database, data: SuggestionInput, hash: string, id: string = crypto.randomUUID()): Promise<string> {
  const days = await db.prepare(`SELECT value FROM settings WHERE key = 'sugerencias_dias_conservacion'`).first<{ value: string }>();
  const keep = Math.min(Math.max(Number(days?.value) || 180, 1), 365);
  await db
    .prepare(
      `INSERT INTO suggestions (id, kind, body, source_url, contact_email, ip_hash, purge_after)
       VALUES (?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?))`,
    )
    .bind(id, data.kind, data.body, data.sourceUrl, data.email, hash, `+${keep} days`)
    .run();
  return id;
}

/** Sentencia del borrado programado (la ejecuta la tarea diaria): solo deja en blanco los datos personales caducados. */
export { PURGE_SUGGESTIONS_SQL as PURGE_SQL } from '@ag/commitments/purge';
