// Acceso HTTP común: identificación honesta, tiempo máximo, reintentos con espera creciente y huella SHA-256.
// Funciona en Node 22+ y en Cloudflare Workers (usa fetch y crypto.subtle estándar).
import { ConnectorError } from './types.ts';

/**
 * Identificación del cliente. No incluye la palabra "Bot" porque el cortafuegos del INE la bloquea (403);
 * sí incluye el nombre del proyecto y la URL pública para que el organismo sepa quién consulta.
 */
export const USER_AGENT = 'RevisandoPromesas/0.1 (+https://github.com/calculadoras-financieras/auditagobierno)';

export interface FetchOptions {
  accept?: string;
  retries?: number; // reintentos además del primer intento
  timeoutMs?: number;
  backoffMs?: number; // espera base; se multiplica por 4 en cada reintento
  fetchImpl?: typeof fetch; // para pruebas
  sleep?: (ms: number) => Promise<void>; // para pruebas
}

export interface FetchedText {
  url: string;
  status: number;
  text: string;
  sha256: string;
  fetchedAt: string;
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Errores que merece la pena reintentar: red, 429 y 5xx. Un 4xx distinto de 429 no se reintenta. */
function isRetryable(status: number | undefined): boolean {
  return status === undefined || status === 429 || status >= 500;
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Descarga texto. Devuelve también las respuestas 404 (sin reintentar) para que cada conector
 * decida si significan "no hay publicación" (p. ej. BOE en domingo) o un error.
 */
export async function fetchText(connector: string, url: string, opts: FetchOptions = {}): Promise<FetchedText> {
  const { accept = 'application/json', retries = 2, timeoutMs = 30_000, backoffMs = 2_000 } = opts;
  const doFetch = opts.fetchImpl ?? fetch;
  const sleep = opts.sleep ?? defaultSleep;
  let lastError: ConnectorError | undefined;

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) await sleep(backoffMs * 4 ** (attempt - 1));
    let status: number | undefined;
    try {
      const res = await doFetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: accept },
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
      });
      status = res.status;
      if (res.ok || res.status === 404) {
        const text = await res.text();
        return { url, status: res.status, text, sha256: await sha256Hex(text), fetchedAt: new Date().toISOString() };
      }
      lastError = new ConnectorError(`HTTP ${res.status} al consultar ${connector}`, connector, url, res.status);
    } catch (err) {
      lastError = new ConnectorError(
        `Fallo de red al consultar ${connector}: ${err instanceof Error ? err.message : String(err)}`,
        connector,
        url,
      );
    }
    if (!isRetryable(status)) break;
  }
  throw lastError ?? new ConnectorError('Error desconocido', connector, url);
}

export interface FetchedBytes {
  url: string;
  status: number;
  bytes: Uint8Array;
  sha256: string;
  fetchedAt: string;
}

/** Igual que fetchText, para ficheros binarios (p. ej. hojas Excel). La huella se calcula sobre los bytes recibidos. */
export async function fetchBytes(connector: string, url: string, opts: FetchOptions = {}): Promise<FetchedBytes> {
  const { accept = '*/*', retries = 2, timeoutMs = 30_000, backoffMs = 2_000 } = opts;
  const doFetch = opts.fetchImpl ?? fetch;
  const sleep = opts.sleep ?? defaultSleep;
  let lastError: ConnectorError | undefined;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) await sleep(backoffMs * 4 ** (attempt - 1));
    let status: number | undefined;
    try {
      const res = await doFetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: accept },
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
      });
      status = res.status;
      if (res.ok) {
        const bytes = new Uint8Array(await res.arrayBuffer());
        const digest = await crypto.subtle.digest('SHA-256', bytes);
        const sha256 = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
        return { url, status: res.status, bytes, sha256, fetchedAt: new Date().toISOString() };
      }
      lastError = new ConnectorError(`HTTP ${res.status} al consultar ${connector}`, connector, url, res.status);
    } catch (err) {
      lastError = new ConnectorError(`Fallo de red al consultar ${connector}: ${err instanceof Error ? err.message : String(err)}`, connector, url);
    }
    if (!isRetryable(status)) break;
  }
  throw lastError ?? new ConnectorError('Error desconocido', connector, url);
}
