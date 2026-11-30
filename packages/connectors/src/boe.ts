// Conector del BOE (API de datos abiertos, sumario diario).
// Documentación: https://www.boe.es/datosabiertos/documentos/APIsumarioBOE.pdf
// Los días sin BOE (domingos) la API responde 404: se devuelve null, no un error.
import { z } from 'zod';
import { fetchText } from './http.ts';
import { ConnectorError } from './types.ts';

const BASE = 'https://www.boe.es/datosabiertos/api/boe/sumario';

export interface BoeItem {
  identificador: string; // p. ej. BOE-A-2026-25020
  titulo: string;
  fechaPublicacion: string; // AAAA-MM-DD
  seccionCodigo: string;
  seccionNombre: string;
  departamento: string;
  epigrafe: string | null;
  urlPdf: string | null;
  urlHtml: string | null;
  urlXml: string | null;
}

export interface BoeSumario {
  fecha: string;
  numero: string | null;
  sourceUrl: string;
  fetchedAt: string;
  payloadSha256: string;
  items: BoeItem[];
}

/** La API devuelve un objeto cuando hay un único elemento y una lista cuando hay varios. */
const asArray = <T>(x: T | T[] | undefined | null): T[] => (x == null ? [] : Array.isArray(x) ? x : [x]);

const UrlField = z.union([z.string(), z.object({ texto: z.string() }).passthrough()]).optional();
const ItemSchema = z.object({
  identificador: z.string(),
  titulo: z.string(),
  url_pdf: UrlField,
  url_html: UrlField,
  url_xml: UrlField,
}).passthrough();
type RawItem = z.infer<typeof ItemSchema>;

const urlOf = (u: RawItem['url_pdf']): string | null => (u == null ? null : typeof u === 'string' ? u : u.texto);

function toIsoDate(yyyymmdd: string): string {
  if (!/^\d{8}$/.test(yyyymmdd)) throw new Error(`Fecha no válida: ${yyyymmdd}`);
  return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
}

export function boeSumarioUrl(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) throw new Error(`Fecha no válida: ${isoDate}`);
  return `${BASE}/${isoDate.replaceAll('-', '')}`;
}

// La estructura se recorre de forma tolerante (objeto o lista en cada nivel), pero cada elemento final se valida.
type Node = Record<string, unknown>;

export function parseBoeSumario(json: unknown, meta: Pick<BoeSumario, 'sourceUrl' | 'fetchedAt' | 'payloadSha256'>): BoeSumario {
  const fail = (msg: string) => new ConnectorError(`Sumario del BOE con formato inesperado: ${msg}`, 'boe', meta.sourceUrl);
  const sumario = (json as { data?: { sumario?: Node } })?.data?.sumario;
  if (!sumario) throw fail('falta data.sumario');
  const fechaRaw = (sumario['metadatos'] as Node | undefined)?.['fecha_publicacion'];
  if (typeof fechaRaw !== 'string') throw fail('falta la fecha de publicación');
  const fecha = toIsoDate(fechaRaw);

  const items: BoeItem[] = [];
  let numero: string | null = null;
  for (const diario of asArray(sumario['diario'] as Node | Node[])) {
    numero ??= typeof diario['numero'] === 'string' ? diario['numero'] : null;
    for (const seccion of asArray(diario['seccion'] as Node | Node[])) {
      const seccionCodigo = String(seccion['codigo'] ?? '');
      const seccionNombre = String(seccion['nombre'] ?? '');
      for (const dep of asArray(seccion['departamento'] as Node | Node[])) {
        const departamento = String(dep['nombre'] ?? '');
        const push = (raw: unknown, epigrafe: string | null) => {
          const r = ItemSchema.safeParse(raw);
          if (!r.success) throw fail(`elemento no válido en ${seccionCodigo}/${departamento}`);
          items.push({
            identificador: r.data.identificador,
            titulo: r.data.titulo.trim(),
            fechaPublicacion: fecha,
            seccionCodigo,
            seccionNombre,
            departamento,
            epigrafe,
            urlPdf: urlOf(r.data.url_pdf),
            urlHtml: urlOf(r.data.url_html),
            urlXml: urlOf(r.data.url_xml),
          });
        };
        for (const it of asArray(dep['item'] as unknown)) push(it, null);
        for (const ep of asArray(dep['epigrafe'] as Node | Node[])) {
          for (const it of asArray(ep['item'] as unknown)) push(it, String(ep['nombre'] ?? '') || null);
        }
      }
    }
  }
  return { fecha, numero, items, ...meta };
}

/** Devuelve null si ese día no hay BOE (respuesta 404 de la API). */
export async function fetchBoeSumario(isoDate: string, opts: { fetchImpl?: typeof fetch } = {}): Promise<BoeSumario | null> {
  const url = boeSumarioUrl(isoDate);
  const res = await fetchText('boe', url, opts.fetchImpl ? { fetchImpl: opts.fetchImpl } : {});
  if (res.status === 404) return null;
  let json: unknown;
  try {
    json = JSON.parse(res.text);
  } catch {
    throw new ConnectorError('El BOE no devolvió JSON', 'boe', url, res.status);
  }
  return parseBoeSumario(json, { sourceUrl: url, fetchedAt: res.fetchedAt, payloadSha256: res.sha256 });
}
