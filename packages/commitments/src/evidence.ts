// Herramientas de evidencias: huella digital de documentos, comprobación de enlaces y copias archivadas.
import { createHash } from 'node:crypto';

export const USER_AGENT = 'RevisandoPromesas/0.1 (+https://github.com/calculadoras-financieras/auditagobierno)';

/** Descarga un documento y calcula su huella SHA-256 sin guardarlo en el repositorio. */
export async function hashUrl(url: string, fetchImpl: typeof fetch = fetch): Promise<{ sha256: string; bytes: number; contentType: string | null }> {
  const res = await fetchImpl(url, { headers: { 'User-Agent': USER_AGENT }, redirect: 'follow', signal: AbortSignal.timeout(120_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} al descargar ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  return { sha256: createHash('sha256').update(buf).digest('hex'), bytes: buf.length, contentType: res.headers.get('content-type') };
}

export type LinkStatus = 'ok' | 'redirigido' | 'no_disponible';

/** Comprueba si un enlace sigue disponible (HEAD; si el servidor no lo admite, GET). Un 403 se informa aparte: puede ser un bloqueo, no un enlace roto. */
export async function checkLink(url: string, fetchImpl: typeof fetch = fetch): Promise<{ status: LinkStatus; http: number | null; finalUrl: string | null; note?: string }> {
  const tryOnce = async (method: 'HEAD' | 'GET') =>
    fetchImpl(url, { method, headers: { 'User-Agent': USER_AGENT }, redirect: 'manual', signal: AbortSignal.timeout(30_000) });
  try {
    let res = await tryOnce('HEAD');
    if (res.status === 405 || res.status === 501) res = await tryOnce('GET');
    if (res.status >= 300 && res.status < 400) return { status: 'redirigido', http: res.status, finalUrl: res.headers.get('location') };
    if (res.ok) return { status: 'ok', http: res.status, finalUrl: url };
    if (res.status === 403 || res.status === 429) return { status: 'ok', http: res.status, finalUrl: url, note: 'acceso bloqueado o limitado al robot: no se marca como caído' };
    return { status: 'no_disponible', http: res.status, finalUrl: null };
  } catch (e) {
    return { status: 'no_disponible', http: null, finalUrl: null, note: (e as Error).message };
  }
}

/** Busca una copia ya archivada en Internet Archive (solo consulta; no crea copias). */
export async function findArchivedCopy(url: string, fetchImpl: typeof fetch = fetch): Promise<string | null> {
  const res = await fetchImpl(`https://archive.org/wayback/available?url=${encodeURIComponent(url)}`, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) return null;
  const j = (await res.json()) as { archived_snapshots?: { closest?: { available?: boolean; url?: string } } };
  const c = j.archived_snapshots?.closest;
  return c?.available && c.url ? c.url.replace(/^http:/, 'https:') : null;
}
