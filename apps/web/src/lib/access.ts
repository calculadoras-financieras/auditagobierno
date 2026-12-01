// Verificación de identidad del panel con Cloudflare Access.
// Cloudflare Access pide el inicio de sesión ANTES de que la petición llegue a la web y añade un token firmado
// (cabecera Cf-Access-Jwt-Assertion). Aquí se comprueba de nuevo ese token (defensa en profundidad):
// firma RS256 con las claves públicas del equipo, audiencia (AUD) de la aplicación, emisor y caducidad.

export interface AccessConfig {
  teamDomain: string; // p. ej. https://mi-equipo.cloudflareaccess.com
  aud: string; // etiqueta AUD de la aplicación de Access
}

export interface AccessIdentity {
  email: string;
  sub: string;
}

type Jwk = JsonWebKey & { kid?: string };

const b64urlToBytes = (s: string): Uint8Array<ArrayBuffer> => {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};
const decodeJson = (s: string) => JSON.parse(new TextDecoder().decode(b64urlToBytes(s))) as Record<string, unknown>;

let cache: { url: string; keys: Jwk[]; at: number } | null = null;

async function getKeys(teamDomain: string, fetchImpl: typeof fetch, now: number): Promise<Jwk[]> {
  const url = `${teamDomain.replace(/\/$/, '')}/cdn-cgi/access/certs`;
  if (cache && cache.url === url && now - cache.at < 10 * 60_000) return cache.keys;
  const res = await fetchImpl(url);
  if (!res.ok) throw new Error(`No se pudieron obtener las claves de Access (HTTP ${res.status})`);
  const body = (await res.json()) as { keys?: Jwk[] };
  const keys = body.keys ?? [];
  cache = { url, keys, at: now };
  return keys;
}

/** Devuelve la identidad si el token es válido; si no, lanza un error con el motivo. */
export async function verifyAccessJwt(
  token: string,
  cfg: AccessConfig,
  opts: { fetchImpl?: typeof fetch; now?: number } = {},
): Promise<AccessIdentity> {
  const now = opts.now ?? Date.now();
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Token mal formado');
  const [h, p, sig] = parts as [string, string, string];
  const header = decodeJson(h);
  const payload = decodeJson(p);
  if (header['alg'] !== 'RS256') throw new Error('Algoritmo no admitido');

  const keys = await getKeys(cfg.teamDomain, opts.fetchImpl ?? fetch, now);
  const jwk = keys.find((k) => k.kid === header['kid']);
  if (!jwk) throw new Error('Clave de firma desconocida');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlToBytes(sig), new TextEncoder().encode(`${h}.${p}`));
  if (!ok) throw new Error('Firma no válida');

  const aud = payload['aud'];
  if (!(Array.isArray(aud) ? aud.includes(cfg.aud) : aud === cfg.aud)) throw new Error('Audiencia (AUD) incorrecta');
  if (payload['iss'] !== cfg.teamDomain.replace(/\/$/, '')) throw new Error('Emisor incorrecto');
  const sec = Math.floor(now / 1000);
  if (typeof payload['exp'] !== 'number' || payload['exp'] < sec) throw new Error('Token caducado');
  if (typeof payload['nbf'] === 'number' && payload['nbf'] > sec + 60) throw new Error('Token aún no válido');
  const email = payload['email'];
  if (typeof email !== 'string' || !email.includes('@')) throw new Error('El token no contiene un correo');
  return { email: email.toLowerCase(), sub: String(payload['sub'] ?? '') };
}

/** Solo para pruebas. */
export const _resetAccessCache = () => { cache = null; };
