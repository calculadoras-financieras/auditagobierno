// Lector mínimo de hojas Excel antiguas (.xls, formato BIFF8 dentro de un contenedor «Compound File»).
// Lo usa el conector del Ministerio de Vivienda, que solo publica sus series en este formato.
// Solo lee lo necesario para tablas estadísticas: textos (tabla de cadenas compartidas) y números (NUMBER, RK,
// MULRK y resultados numéricos o de texto de fórmulas) de la PRIMERA hoja. Sin dependencias externas.
// Se comprobó celda a celda contra la librería de referencia xlrd 2.0.1 con los ficheros reales (docs/10-conectores.md).

export type CellValue = string | number;

export class XlsError extends Error {
  constructor(message: string) {
    super(`Excel no válido: ${message}`);
    this.name = 'XlsError';
  }
}

// --------------------------------------------------------------------------------------- contenedor (CFB)

const ENDOFCHAIN = 0xfffffffe;
const FREESECT = 0xffffffff;

function readStream(buf: Uint8Array, name: string): Uint8Array {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const sig = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
  if (buf.length < 512 || sig.some((b, i) => buf[i] !== b)) throw new XlsError('no es un fichero Excel antiguo (.xls)');
  const sectorSize = 1 << dv.getUint16(0x1e, true);
  const miniSectorSize = 1 << dv.getUint16(0x20, true);
  const firstDirSector = dv.getUint32(0x30, true);
  const miniCutoff = dv.getUint32(0x38, true);
  const firstMiniFat = dv.getUint32(0x3c, true);
  const firstDifat = dv.getUint32(0x44, true);
  const numDifat = dv.getUint32(0x48, true);
  const sectorOffset = (s: number) => 512 + s * sectorSize;

  // Lista de sectores de la tabla de asignación (FAT): 109 en la cabecera + cadena DIFAT.
  const fatSectors: number[] = [];
  for (let i = 0; i < 109; i++) {
    const s = dv.getUint32(0x4c + i * 4, true);
    if (s !== FREESECT) fatSectors.push(s);
  }
  let difat = firstDifat;
  for (let n = 0; n < numDifat && difat !== ENDOFCHAIN && difat !== FREESECT; n++) {
    const off = sectorOffset(difat);
    const per = sectorSize / 4 - 1;
    for (let i = 0; i < per; i++) {
      const s = dv.getUint32(off + i * 4, true);
      if (s !== FREESECT) fatSectors.push(s);
    }
    difat = dv.getUint32(off + per * 4, true);
  }
  const fat: number[] = [];
  for (const s of fatSectors) {
    const off = sectorOffset(s);
    for (let i = 0; i < sectorSize / 4; i++) fat.push(dv.getUint32(off + i * 4, true));
  }

  const chain = (start: number, table: number[]): number[] => {
    const out: number[] = [];
    for (let s = start; s !== ENDOFCHAIN && s !== FREESECT; s = table[s]!) {
      if (s >= table.length || out.length > table.length) throw new XlsError('cadena de sectores dañada');
      out.push(s);
    }
    return out;
  };
  const readChain = (start: number, size: number): Uint8Array => {
    const out = new Uint8Array(Math.max(size, 0));
    let pos = 0;
    for (const s of chain(start, fat)) {
      const n = Math.min(sectorSize, size - pos);
      if (n <= 0) break;
      out.set(buf.subarray(sectorOffset(s), sectorOffset(s) + n), pos);
      pos += n;
    }
    return out;
  };

  // Directorio: entradas de 128 bytes.
  const dirSectors = chain(firstDirSector, fat);
  const dir = new Uint8Array(dirSectors.length * sectorSize);
  dirSectors.forEach((s, i) => dir.set(buf.subarray(sectorOffset(s), sectorOffset(s) + sectorSize), i * sectorSize));
  const ddv = new DataView(dir.buffer);
  const entries: { name: string; type: number; start: number; size: number }[] = [];
  for (let off = 0; off + 128 <= dir.length; off += 128) {
    const nameLen = ddv.getUint16(off + 0x40, true);
    let entryName = '';
    for (let i = 0; i + 2 < nameLen; i += 2) entryName += String.fromCharCode(ddv.getUint16(off + i, true));
    entries.push({ name: entryName, type: dir[off + 0x42]!, start: ddv.getUint32(off + 0x74, true), size: ddv.getUint32(off + 0x78, true) });
  }
  const root = entries.find((e) => e.type === 5);
  const entry = entries.find((e) => e.type === 2 && e.name === name) ?? entries.find((e) => e.type === 2 && e.name === 'Book');
  if (!entry || !root) throw new XlsError(`no contiene el flujo «${name}»`);
  if (entry.size >= miniCutoff) return readChain(entry.start, entry.size);

  // Flujos pequeños: van en el «mini stream» (dentro del flujo raíz), con su propia tabla.
  const miniStream = readChain(root.start, root.size);
  const miniFatBytes = readChain(firstMiniFat, chain(firstMiniFat, fat).length * sectorSize);
  const mdv = new DataView(miniFatBytes.buffer);
  const miniFat: number[] = [];
  for (let i = 0; i + 4 <= miniFatBytes.length; i += 4) miniFat.push(mdv.getUint32(i, true));
  const out = new Uint8Array(entry.size);
  let pos = 0;
  for (const s of chain(entry.start, miniFat)) {
    const n = Math.min(miniSectorSize, entry.size - pos);
    if (n <= 0) break;
    out.set(miniStream.subarray(s * miniSectorSize, s * miniSectorSize + n), pos);
    pos += n;
  }
  return out;
}

// --------------------------------------------------------------------------------------- registros BIFF8

/** Número «RK» de Excel: entero o decimal comprimido en 30 bits, posiblemente dividido entre 100. */
export function decodeRk(rk: number): number {
  const div100 = (rk & 1) !== 0;
  let v: number;
  if ((rk & 2) !== 0) {
    v = rk >> 2; // entero con signo de 30 bits
  } else {
    const b = new DataView(new ArrayBuffer(8));
    b.setUint32(0, 0, true);
    b.setUint32(4, rk & 0xfffffffc, true);
    v = b.getFloat64(0, true);
  }
  return div100 ? v / 100 : v;
}

interface Rec { type: number; data: Uint8Array }

function records(stream: Uint8Array): Rec[] {
  const out: Rec[] = [];
  const dv = new DataView(stream.buffer, stream.byteOffset, stream.byteLength);
  for (let off = 0; off + 4 <= stream.length; ) {
    const type = dv.getUint16(off, true);
    const len = dv.getUint16(off + 2, true);
    out.push({ type, data: stream.subarray(off + 4, off + 4 + len) });
    off += 4 + len;
  }
  return out;
}

/** Tabla de cadenas compartidas (SST + CONTINUE). Un texto puede continuar en el registro siguiente. */
function readSst(parts: Uint8Array[]): string[] {
  let pi = 0;
  let pos = 8; // salta el total y el número de cadenas únicas
  const dv0 = new DataView(parts[0]!.buffer, parts[0]!.byteOffset, parts[0]!.byteLength);
  const unique = dv0.getUint32(4, true);
  const cur = () => parts[pi]!;
  const ensure = () => {
    while (pi < parts.length && pos >= cur().length) { pi++; pos = 0; }
    if (pi >= parts.length) throw new XlsError('tabla de textos incompleta');
  };
  const u8 = () => { ensure(); return cur()[pos++]!; };
  const u16 = () => u8() | (u8() << 8);
  const u32 = () => (u16() | (u16() << 16)) >>> 0;
  const skip = (n: number) => { for (let i = 0; i < n; i++) u8(); };
  const strings: string[] = [];
  for (let k = 0; k < unique; k++) {
    const cch = u16();
    let flags = u8();
    const runs = flags & 0x08 ? u16() : 0;
    const ext = flags & 0x04 ? u32() : 0;
    let s = '';
    let left = cch;
    while (left > 0) {
      if (pos >= cur().length) {
        // El texto sigue en el registro CONTINUE siguiente, que empieza con un nuevo byte de opciones.
        pi++; pos = 0;
        if (pi >= parts.length) throw new XlsError('texto cortado');
        flags = u8();
      }
      const wide = (flags & 0x01) !== 0;
      const avail = wide ? Math.floor((cur().length - pos) / 2) : cur().length - pos;
      const take = Math.min(left, avail);
      for (let i = 0; i < take; i++) s += String.fromCharCode(wide ? u16() : u8());
      left -= take;
    }
    skip(runs * 4 + ext);
    strings.push(s);
  }
  return strings;
}

/** Lee la primera hoja como mapa «fila,columna» → valor (texto o número). */
export function readFirstSheet(file: Uint8Array): { name: string; cells: Map<string, CellValue> } {
  const recs = records(readStream(file, 'Workbook'));
  let sst: string[] = [];
  let sheetName = '';
  const cells = new Map<string, CellValue>();
  let depth = 0; // 1 = datos generales del libro; 2 = primera hoja
  let pendingFormula: string | null = null;
  for (let i = 0; i < recs.length; i++) {
    const { type, data } = recs[i]!;
    const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
    if (type === 0x0809) { depth++; continue; } // BOF
    if (type === 0x000a) { if (depth >= 2) break; continue; } // EOF: tras la primera hoja, se termina
    if (depth === 1) {
      if (type === 0x00fc) {
        const parts = [data];
        while (recs[i + 1]?.type === 0x003c) parts.push(recs[++i]!.data);
        sst = readSst(parts);
      } else if (type === 0x0085 && !sheetName) {
        const len = data[6]!;
        const wide = (data[7]! & 1) !== 0;
        sheetName = wide
          ? String.fromCharCode(...Array.from({ length: len }, (_, j) => dv.getUint16(8 + j * 2, true)))
          : String.fromCharCode(...data.subarray(8, 8 + len));
      }
      continue;
    }
    if (depth !== 2) continue;
    const at = (r: number, c: number) => `${r},${c}`;
    switch (type) {
      case 0x00fd: // LABELSST
        cells.set(at(dv.getUint16(0, true), dv.getUint16(2, true)), sst[dv.getUint32(6, true)] ?? '');
        break;
      case 0x0203: // NUMBER
        cells.set(at(dv.getUint16(0, true), dv.getUint16(2, true)), dv.getFloat64(6, true));
        break;
      case 0x027e: // RK
        cells.set(at(dv.getUint16(0, true), dv.getUint16(2, true)), decodeRk(dv.getUint32(6, true)));
        break;
      case 0x00bd: { // MULRK
        const row = dv.getUint16(0, true);
        const first = dv.getUint16(2, true);
        const n = (data.length - 6) / 6;
        for (let j = 0; j < n; j++) cells.set(at(row, first + j), decodeRk(dv.getUint32(4 + j * 6 + 2, true)));
        break;
      }
      case 0x0204: { // LABEL (poco habitual en BIFF8)
        const len = dv.getUint16(6, true);
        const wide = (data[8]! & 1) !== 0;
        const s = wide
          ? String.fromCharCode(...Array.from({ length: len }, (_, j) => dv.getUint16(9 + j * 2, true)))
          : String.fromCharCode(...data.subarray(9, 9 + len));
        cells.set(at(dv.getUint16(0, true), dv.getUint16(2, true)), s);
        break;
      }
      case 0x0006: { // FORMULA: se usa el resultado guardado
        const key = at(dv.getUint16(0, true), dv.getUint16(2, true));
        if (dv.getUint16(12, true) !== 0xffff) cells.set(key, dv.getFloat64(6, true));
        else if (data[6] === 0) pendingFormula = key; // el texto llega en el registro STRING siguiente
        break;
      }
      case 0x0207: { // STRING (resultado de texto de una fórmula)
        if (!pendingFormula) break;
        const len = dv.getUint16(0, true);
        const wide = (data[2]! & 1) !== 0;
        const s = wide
          ? String.fromCharCode(...Array.from({ length: len }, (_, j) => dv.getUint16(3 + j * 2, true)))
          : String.fromCharCode(...data.subarray(3, 3 + len));
        cells.set(pendingFormula, s);
        pendingFormula = null;
        break;
      }
    }
  }
  if (depth < 2) throw new XlsError('no se encontró ninguna hoja');
  return { name: sheetName, cells };
}
