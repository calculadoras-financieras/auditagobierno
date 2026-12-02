// Lector mínimo de hojas Excel modernas (.xlsx: un ZIP con XML dentro). Sin dependencias externas: funciona en Node
// y en Cloudflare Workers (descompresión con DecompressionStream «deflate-raw»).
// Solo lee lo necesario para tablas estadísticas: textos (tabla de cadenas compartidas, texto en línea y resultados de
// texto de fórmulas) y números (valores guardados). No evalúa fórmulas ni formatos: devuelve el valor almacenado.
// Lo usa el conector de pensiones de la Seguridad Social (packages/connectors/src/pensiones.ts).
import type { CellValue } from './xls.ts';

export class XlsxError extends Error {
  constructor(message: string) {
    super(`Excel (.xlsx) no válido: ${message}`);
    this.name = 'XlsxError';
  }
}

// --------------------------------------------------------------------------------------------------- ZIP

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Lee el directorio central del ZIP y devuelve un lector de ficheros por nombre. */
export function openZip(buf: Uint8Array): { names: string[]; read: (name: string) => Promise<Uint8Array> } {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (buf.length < 22 || dv.getUint32(0, true) !== 0x04034b50) throw new XlsxError('no es un fichero ZIP');
  // Fin del directorio central: firma 0x06054b50, buscando hacia atrás (puede haber un comentario de hasta 64 KB).
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 0xffff); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new XlsxError('falta el directorio central del ZIP');
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const entries = new Map<string, { method: number; compSize: number; size: number; local: number }>();
  const dec = new TextDecoder('utf-8');
  for (let n = 0; n < count; n++) {
    if (p + 46 > buf.length || dv.getUint32(p, true) !== 0x02014b50) throw new XlsxError('directorio central dañado');
    const method = dv.getUint16(p + 10, true);
    const compSize = dv.getUint32(p + 20, true);
    const size = dv.getUint32(p + 24, true);
    const nameLen = dv.getUint16(p + 28, true);
    const extraLen = dv.getUint16(p + 30, true);
    const commentLen = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const name = dec.decode(buf.subarray(p + 46, p + 46 + nameLen));
    entries.set(name, { method, compSize, size, local });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return {
    names: [...entries.keys()],
    async read(name: string) {
      const e = entries.get(name);
      if (!e) throw new XlsxError(`falta «${name}» dentro del fichero`);
      if (dv.getUint32(e.local, true) !== 0x04034b50) throw new XlsxError(`cabecera local dañada en «${name}»`);
      const start = e.local + 30 + dv.getUint16(e.local + 26, true) + dv.getUint16(e.local + 28, true);
      const raw = buf.subarray(start, start + e.compSize);
      let out: Uint8Array;
      if (e.method === 0) out = raw;
      else if (e.method === 8) out = await inflateRaw(raw);
      else throw new XlsxError(`compresión no admitida (${e.method}) en «${name}»`);
      if (out.length !== e.size) throw new XlsxError(`tamaño inesperado al descomprimir «${name}»`);
      return out;
    },
  };
}

// --------------------------------------------------------------------------------------------------- XML

/** Decodifica las entidades XML (las cinco predefinidas y las numéricas). */
export function xmlText(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e: string) => {
    const k = e.toLowerCase();
    if (k === 'amp') return '&';
    if (k === 'lt') return '<';
    if (k === 'gt') return '>';
    if (k === 'quot') return '"';
    if (k === 'apos') return "'";
    return String.fromCodePoint(k.startsWith('#x') ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10));
  });
}

const attr = (attrs: string, name: string) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attrs)?.[1];
/** Texto de un elemento con texto enriquecido: une todos los <t> (y no los de la fonética <rPh>). */
const richText = (inner: string) =>
  [...inner.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>|<t(?:\s[^>]*)?\/>/g)].map((m) => xmlText(m[1] ?? '')).join('');

function sharedStrings(xml: string): string[] {
  return [...xml.matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)].map((m) => richText(m[1] ?? ''));
}

/** Celdas de una hoja: referencia («B5») → valor (texto o número). Las celdas vacías no aparecen. */
export function parseSheetXml(xml: string, strings: string[]): Map<string, CellValue> {
  const cells = new Map<string, CellValue>();
  for (const m of xml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
    const attrs = m[1] ?? '';
    const inner = m[2] ?? '';
    const ref = attr(attrs, 'r');
    if (!ref) throw new XlsxError('celda sin referencia');
    const t = attr(attrs, 't') ?? 'n';
    if (t === 'inlineStr') {
      const is = /<is>([\s\S]*?)<\/is>/.exec(inner);
      if (is) cells.set(ref, richText(is[1]!));
      continue;
    }
    const v = /<v>([\s\S]*?)<\/v>/.exec(inner)?.[1];
    if (v === undefined) continue;
    if (t === 's') {
      const s = strings[Number(v)];
      if (s === undefined) throw new XlsxError(`cadena compartida ${v} inexistente (${ref})`);
      cells.set(ref, s);
    } else if (t === 'str' || t === 'e') cells.set(ref, xmlText(v));
    else if (t === 'b') cells.set(ref, Number(v));
    else {
      const n = Number(v);
      if (!Number.isFinite(n)) throw new XlsxError(`número no válido en ${ref}: «${v}»`);
      cells.set(ref, n);
    }
  }
  return cells;
}

/** Valor original de los números tal como están guardados en el XML (sin pasar por Number), para conservarlo. */
export function rawNumbers(xml: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of xml.matchAll(/<c\b([^>]*?)>([\s\S]*?)<\/c>/g)) {
    const t = attr(m[1] ?? '', 't') ?? 'n';
    const v = /<v>([\s\S]*?)<\/v>/.exec(m[2] ?? '')?.[1];
    const ref = attr(m[1] ?? '', 'r');
    if (t === 'n' && v !== undefined && ref) out.set(ref, v);
  }
  return out;
}

export interface XlsxSheet {
  name: string;
  cells: Map<string, CellValue>;
  /** Números tal como están escritos en el fichero (p. ej. «1379.0490810009774»). */
  raw: Map<string, string>;
}

/** Lee la hoja cuyo nombre cumple `sheet` (texto exacto o expresión regular). */
export async function readXlsxSheet(file: Uint8Array, sheet: string | RegExp): Promise<XlsxSheet> {
  const zip = openZip(file);
  const dec = new TextDecoder('utf-8');
  const wb = dec.decode(await zip.read('xl/workbook.xml'));
  const rels = dec.decode(await zip.read('xl/_rels/workbook.xml.rels'));
  const sheets = [...wb.matchAll(/<sheet\b([^>]*)\/?>/g)].map((m) => ({ name: xmlText(attr(m[1]!, 'name') ?? ''), rid: attr(m[1]!, 'r:id') ?? '' }));
  const found = sheets.find((s) => (typeof sheet === 'string' ? s.name === sheet : sheet.test(s.name)));
  if (!found) throw new XlsxError(`no está la hoja ${String(sheet)} (hay: ${sheets.map((s) => s.name).join(', ')})`);
  const rel = [...rels.matchAll(/<Relationship\b([^>]*)\/?>/g)].map((m) => m[1]!).find((a) => attr(a, 'Id') === found.rid);
  const target = rel ? attr(rel, 'Target') : undefined;
  if (!target) throw new XlsxError(`no se encuentra el fichero de la hoja «${found.name}»`);
  const path = target.startsWith('/') ? target.slice(1) : `xl/${target}`;
  const strings = zip.names.includes('xl/sharedStrings.xml') ? sharedStrings(dec.decode(await zip.read('xl/sharedStrings.xml'))) : [];
  const xml = dec.decode(await zip.read(path));
  return { name: found.name, cells: parseSheetXml(xml, strings), raw: rawNumbers(xml) };
}

/** Separa «B12» en columna («B») y fila (12). */
export function splitRef(ref: string): { col: string; row: number } {
  const m = /^([A-Z]+)(\d+)$/.exec(ref);
  if (!m) throw new XlsxError(`referencia de celda no válida: ${ref}`);
  return { col: m[1]!, row: Number(m[2]) };
}
