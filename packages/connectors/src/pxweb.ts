// Descarga en CSV de una tabla PX-Web usando su propio formulario público (elegir valores → continuar → descargar el CSV).
// Se usa porque los enlaces de «consulta guardada» (/PXWeb/sq/…) de la Seguridad Social dejaron de existir (404, dic-2026).
import { USER_AGENT, type FetchedBytes, type FetchOptions } from './http.ts';
import { ConnectorError } from './types.ts';

const CSV_FORMAT = 'FileTypeCsvWithHeadingAndSemiColon';

const decodeEntities = (s: string) =>
  s.replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const attr = (tag: string, name: string) => {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'));
  return m ? decodeEntities(m[1]!) : undefined;
};

export function hiddenFields(html: string): [string, string][] {
  return (html.match(/<input\b[^>]*>/gi) ?? [])
    .filter((t) => attr(t, 'type')?.toLowerCase() === 'hidden' && attr(t, 'name'))
    .map((t) => [attr(t, 'name')!, attr(t, 'value') ?? '']);
}

export function listBoxes(html: string): { name: string; options: { value: string; text: string }[] }[] {
  return [...html.matchAll(/(<select\b[^>]*>)([\s\S]*?)<\/select>/gi)].map((m) => ({
    name: attr(m[1]!, 'name') ?? '',
    options: [...m[2]!.matchAll(/(<option\b[^>]*>)([\s\S]*?)<\/option>/gi)].map((o) => ({ value: attr(o[1]!, 'value') ?? '', text: decodeEntities(o[2]!).trim() })),
  }));
}

/**
 * `choose` recibe los textos de cada lista (en el orden de la página) y devuelve cuáles seleccionar.
 * Si la página cambia y falta lo esperado, falla: nunca se descarga «algo parecido».
 */
export async function fetchPxWebCsv(connector: string, tableUrl: string, choose: (text: string, list: number) => boolean, lists: number, opts: FetchOptions = {}): Promise<FetchedBytes> {
  const { retries = 2, timeoutMs = 120_000, backoffMs = 2_000 } = opts;
  const doFetch = opts.fetchImpl ?? fetch;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));

  async function attempt(): Promise<FetchedBytes> {
    const cookies = new Map<string, string>();
    // Las redirecciones se siguen a mano para conservar las cookies de la sesión del formulario.
    async function request(url: string, body?: URLSearchParams): Promise<{ res: Response; url: string }> {
      for (let hop = 0; hop < 5; hop++) {
        const headers: Record<string, string> = { 'User-Agent': USER_AGENT, Accept: '*/*' };
        if (cookies.size) headers.Cookie = [...cookies].map(([k, v]) => `${k}=${v}`).join('; ');
        if (body) headers['Content-Type'] = 'application/x-www-form-urlencoded';
        const res = await doFetch(url, { method: body ? 'POST' : 'GET', headers, ...(body ? { body: body.toString() } : {}), redirect: 'manual', signal: AbortSignal.timeout(timeoutMs) });
        for (const c of res.headers.getSetCookie()) {
          const [pair] = c.split(';');
          const i = pair!.indexOf('=');
          cookies.set(pair!.slice(0, i), pair!.slice(i + 1));
        }
        const location = res.headers.get('location');
        if (res.status >= 300 && res.status < 400 && location) {
          url = new URL(location, url).href;
          body = undefined;
          continue;
        }
        if (!res.ok) throw new ConnectorError(`HTTP ${res.status} al consultar ${connector}`, connector, url, res.status);
        return { res, url };
      }
      throw new ConnectorError('Demasiadas redirecciones', connector, url);
    }

    const form = await request(tableUrl);
    const formHtml = await form.res.text();
    const boxes = listBoxes(formHtml);
    if (boxes.length !== lists) throw new ConnectorError(`La tabla tiene ${boxes.length} variables y se esperaban ${lists}`, connector, tableUrl);
    const select = new URLSearchParams(hiddenFields(formHtml));
    boxes.forEach((box, i) => {
      const chosen = box.options.filter((o) => choose(o.text, i));
      if (!chosen.length) throw new ConnectorError(`Sin valores que seleccionar en la variable ${i + 1}`, connector, tableUrl);
      for (const o of chosen) select.append(box.name, o.value);
    });
    const button = formHtml.match(/name="([^"]*ButtonViewTable)"/)?.[1];
    if (!button) throw new ConnectorError('No se encuentra el botón «Continuar»', connector, tableUrl);
    select.set(button, 'Continuar');

    // Con los valores elegidos, la web guarda la selección en la sesión y redirige a la página del resultado,
    // que ofrece la descarga como un enlace normal (?downloadfile=…).
    const view = await request(form.url, select);
    const viewHtml = await view.res.text();
    if (!viewHtml.includes(`downloadfile=${CSV_FORMAT}`)) throw new ConnectorError('No se encuentra la opción de grabar como CSV', connector, view.url);

    const file = await request(`${view.url}?downloadfile=${CSV_FORMAT}`);
    if (/text\/html/i.test(file.res.headers.get('content-type') ?? '')) throw new ConnectorError('Se esperaba un CSV y llegó una página web', connector, view.url);
    const bytes = new Uint8Array(await file.res.arrayBuffer());
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const sha256 = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    return { url: tableUrl, status: file.res.status, bytes, sha256, fetchedAt: new Date().toISOString() };
  }

  let lastError: unknown;
  for (let i = 0; i <= retries; i++) {
    if (i > 0) await sleep(backoffMs * 4 ** (i - 1));
    try {
      return await attempt();
    } catch (err) {
      lastError = err instanceof ConnectorError ? err : new ConnectorError(`Fallo de red al consultar ${connector}: ${err instanceof Error ? err.message : String(err)}`, connector, tableUrl);
      const status = (lastError as ConnectorError & { status?: number }).status;
      // Solo se reintentan fallos de red, 429 y 5xx.
      if (err instanceof ConnectorError && !(status === 429 || (status ?? 0) >= 500)) break;
    }
  }
  throw lastError;
}
