// Pruebas del lector de Excel moderno (.xlsx) y del conector de pensiones de la Seguridad Social.
// Los ficheros .xlsx de prueba se FABRICAN aquí (ZIP + XML) con cifras inventadas: no se usan ficheros de terceros.
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crc32, deflateRawSync } from 'node:zlib';
import { describe, expect, test } from 'vitest';
import { fetchPensiones, findRegLinks, parsePensionesXlsx, pensionesSeries, readXlsxSheet, type CellValue, type PensionesEntry } from '../src/index.ts';

// ----------------------------------------------------------------------------------- fabricante de .xlsx mínimo
const enc = new TextEncoder();
const u16 = (n: number) => [n & 0xff, (n >> 8) & 0xff];
const u32 = (n: number) => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >>> 24) & 0xff];

function zip(files: Record<string, string>, store = false): Uint8Array<ArrayBuffer> {
  const local: number[] = [];
  const central: number[] = [];
  for (const [name, content] of Object.entries(files)) {
    const data = enc.encode(content);
    const comp = store ? data : new Uint8Array(deflateRawSync(data));
    const nameB = [...enc.encode(name)];
    const head = [...u16(20), ...u16(0), ...u16(store ? 0 : 8), ...u16(0), ...u16(0), ...u32(crc32(data)), ...u32(comp.length), ...u32(data.length), ...u16(nameB.length), ...u16(0)];
    central.push(...u32(0x02014b50), ...u16(20), ...head, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(local.length), ...nameB);
    local.push(...u32(0x04034b50), ...head, ...nameB, ...comp);
  }
  const n = Object.keys(files).length;
  return new Uint8Array([...local, ...central, ...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(n), ...u16(n), ...u32(central.length), ...u32(local.length), ...u16(0)]);
}

/** Libro con una hoja de índice y la hoja `name`, con las celdas dadas (textos como cadenas compartidas). */
function xlsx(name: string, rows: Record<string, CellValue>, store = false): Uint8Array<ArrayBuffer> {
  const strings: string[] = [];
  const cells = Object.entries(rows).map(([ref, v]) => {
    if (typeof v === 'number') return `<c r="${ref}" s="3"><v>${v}</v></c>`;
    strings.push(v);
    return `<c r="${ref}" s="2" t="s"><v>${strings.length - 1}</v></c>`;
  });
  const esc = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  return zip({
    '[Content_Types].xml': '<Types/>',
    'xl/workbook.xml': `<workbook><sheets><sheet name="Índice" sheetId="1" r:id="rId1"/><sheet name="${name}" sheetId="2" r:id="rId2"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId2" Type="ws" Target="worksheets/sheet2.xml"/><Relationship Id="rId1" Type="ws" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml': '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Índice</t></is></c></row></sheetData></worksheet>',
    'xl/worksheets/sheet2.xml': `<worksheet><sheetData><row r="1">${cells.join('')}<c r="Z1" s="1"/></row></sheetData></worksheet>`,
    'xl/sharedStrings.xml': `<sst>${strings.map((s) => `<si><r><rPr><b/></rPr><t xml:space="preserve">${esc(s.slice(0, 3))}</t></r><r><t>${esc(s.slice(3))}</t></r></si>`).join('')}</sst>`,
  }, store);
}

// Disposición desde 2024 (cifras inventadas: 1.000 pensiones, 1.250.000 € → 1.250 €/mes).
const MODERNA: Record<string, CellValue> = {
  A1: 'PENSIONES EN VIGOR A 1 DE NOVIEMBRE DE 2030\nsegún régimen', A2: 'RÉGIMEN', B2: 'CLASE DE PENSIÓN',
  B3: 'Total pensiones', E3: 'Incapacidad permanente', H3: 'Jubilación',
  B4: 'Número', C4: 'Importe\n(€)', D4: 'P. media\n(€/mes)', E4: 'Número', F4: 'Importe\n(€)', G4: 'P. media\n(€/mes)', H4: 'Número', I4: 'Importe\n(€)', J4: 'P. media\n(€/mes)',
  A5: 'Total sistema', B5: 1000, C5: 1250000.5, D5: 1250.0005, E5: 100, F5: 90000, G5: 900, H5: 600, I5: 900000, J5: 1500,
  A6: 'General', B6: 1, C6: 2, D6: 2,
  A13: 'RÉGIMEN', B13: 'Viudedad', A15: 'Total sistema', B15: 300, C15: 260000.5, D15: 866.67,
};
// Disposición 2021-2023: grupo «Total», sin importe.
const ANTIGUA: Record<string, CellValue> = {
  A2: 'PENSIONES EN VIGOR A 1 DE MARZO DE 2031', A3: 'Régimen ', B3: 'CLASE DE PENSIÓN',
  B4: 'Total', D4: 'Incapacidad permanente', F4: 'Jubilación',
  B5: 'Número', C5: 'P.Media', D5: 'Número', E5: 'P.Media', F5: 'Número', G5: 'P.Media',
  A6: 'Total sistema', B6: 900, C6: 1100.25, D6: 90, E6: 950, F6: 500, G6: 1300.5,
};
// Disposición de 2020: «Datos a 1 de…», Jubilación en el primer bloque y Total en el segundo.
const DE2020: Record<string, CellValue> = {
  A1: 'NÚMERO Y CUANTÍA DE PENSIONES EN VIGOR POR REGÍMENES Y CLASES', A2: 'Datos a 1 de agosto de 2029',
  A3: 'R e g í m e n e s ', B3: 'Incapacidad permanente', D3: 'Jubilación', F3: 'Viudedad',
  B4: 'Número', C4: 'P.Media', D4: 'Número', E4: 'P.Media', F4: 'Número', G4: 'P.Media',
  A12: 'Total sistema', B12: 80, C12: 900, D12: 450, E12: 1200, F12: 200, G12: 700,
  A13: 'R e g í m e n e s ', B13: 'Orfandad', D13: 'Favor de familiares', F13: 'Total',
  B14: 'Número', C14: 'P.Media', D14: 'Número', E14: 'P.Media', F14: 'Número', G14: 'P.Media',
  A22: 'Total sistema', B22: 30, C22: 400, D22: 5, E22: 600, F22: 765, G22: 1000.75,
};

describe('lector de .xlsx', () => {
  test('lee textos compartidos (con formato), texto en línea y números, con y sin compresión', async () => {
    for (const store of [false, true]) {
      const s = await readXlsxSheet(xlsx('Régimen_clase', { A1: 'Total & más', B1: 12.5, C1: 7 }, store), /^R.gimen_clase$/);
      expect(s.name).toBe('Régimen_clase');
      expect(s.cells.get('A1')).toBe('Total & más');
      expect(s.cells.get('B1')).toBe(12.5);
      expect(s.raw.get('C1')).toBe('7');
      expect(s.cells.has('Z1')).toBe(false); // celda vacía
    }
    const idx = await readXlsxSheet(xlsx('X', {}), 'Índice');
    expect(idx.cells.get('A1')).toBe('Índice');
  });
  test('errores claros: no es un ZIP, falta la hoja', async () => {
    await expect(readXlsxSheet(enc.encode('hola, no soy un Excel'), 'A')).rejects.toThrow(/no es un fichero ZIP/);
    await expect(readXlsxSheet(xlsx('Otra', {}), /^R.gimen_clase$/)).rejects.toThrow(/no está la hoja/);
  });
});

describe('pensiones: lectura de la tabla por régimen y clase', () => {
  test('disposición desde 2024: mes, total y jubilación con importe', async () => {
    const p = await parsePensionesXlsx(xlsx('Régimen_clase', MODERNA));
    expect(p).toEqual({ mes: '2030-11', total: { numero: '1000', importe: '1250000.5', media: '1250.0005' }, jubilacion: { numero: '600', importe: '900000', media: '1500' } });
  });
  test('disposición 2021-2023 (hoja REG2, grupo «Total», sin importe)', async () => {
    const p = await parsePensionesXlsx(xlsx('REG2', ANTIGUA));
    expect(p).toEqual({ mes: '2031-03', total: { numero: '900', importe: null, media: '1100.25' }, jubilacion: { numero: '500', importe: null, media: '1300.5' } });
  });
  test('disposición de 2020 (Total en el segundo bloque)', async () => {
    const p = await parsePensionesXlsx(xlsx('REG2', DE2020));
    expect(p.mes).toBe('2029-08');
    expect(p.total).toEqual({ numero: '765', importe: null, media: '1000.75' });
    expect(p.jubilacion).toEqual({ numero: '450', importe: null, media: '1200' });
  });
  test('rechaza una media que no cuadra con importe ÷ número', async () => {
    await expect(parsePensionesXlsx(xlsx('Régimen_clase', { ...MODERNA, D5: 1300 }))).rejects.toThrow(/no cuadra/);
  });
  test('rechaza títulos con meses distintos o sin mes', async () => {
    await expect(parsePensionesXlsx(xlsx('Régimen_clase', { ...MODERNA, A20: 'Pensiones en vigor a 1 de octubre de 2030' }))).rejects.toThrow(/fechas distintas/);
    await expect(parsePensionesXlsx(xlsx('Régimen_clase', { ...MODERNA, A1: 'Pensiones' }))).rejects.toThrow(/mes en el título/);
  });
  test('rechaza que falte la fila «Total sistema»', async () => {
    const { A5: _omit, ...sinTotal } = MODERNA;
    const { A15: _omit2, ...sinNinguno } = sinTotal;
    await expect(parsePensionesXlsx(xlsx('Régimen_clase', sinNinguno))).rejects.toThrow(/Total sistema/);
  });
});

describe('pensiones: enlaces, serie y conector', () => {
  const page = (mes: string) => `<a href="/wps/wcm/connect/wss/abc/REG${mes}.xlsx?MOD=AJPERES&amp;CACHEID=X">(XLS)</a> <a href="/wps/wcm/connect/wss/def/REG${mes}.pdf?MOD=AJPERES">(PDF)</a> <a href="/otro/CA${mes}.xlsx">CA</a>`;
  test('findRegLinks: solo los Excel REG, con la URL completa', () => {
    expect(findRegLinks(page('203011'))).toEqual([{ mes: '2030-11', url: 'https://www.seg-social.es/wps/wcm/connect/wss/abc/REG203011.xlsx?MOD=AJPERES&CACHEID=X' }]);
  });

  const entry = (mes: string, media: string): PensionesEntry => ({
    mes, url: `https://www.seg-social.es/x/REG${mes.replace('-', '')}.xlsx`, sha256: 'a'.repeat(64),
    total: { numero: '1000', importe: null, media }, jubilacion: { numero: '600', importe: '900000', media: '1500' },
  });
  test('serie: valor original intacto, céntimos en el valor numérico y trazabilidad', () => {
    const s = pensionesSeries([entry('2030-10', '1249.996'), entry('2030-09', '1240')], 'media-total', { sourceUrl: 'u', fetchedAt: 'f', payloadSha256: 'h' });
    expect(s.sourceSeriesCode).toBe('segsocial:pensiones:media-total');
    expect(s.observations.map((o) => [o.period, o.valueOriginal, o.valueNumeric])).toEqual([['2030-09', '1240', 1240], ['2030-10', '1249.996', 1250]]);
    expect(s.observations[0]!.sourceFlags).toEqual(['xlsx:https://www.seg-social.es/x/REG203009.xlsx', `sha256:${'a'.repeat(64)}`, 'numero:1000']);
    const j = pensionesSeries([entry('2030-10', '1')], 'media-jubilacion', { sourceUrl: 'u', fetchedAt: 'f', payloadSha256: 'h' });
    expect(j.observations[0]!.sourceFlags).toContain('importe:900000');
  });

  test('conector: añade el mes nuevo de la página del último mes; si no hay nada nuevo, no descarga', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'ag-pensiones-'));
    const file = join(dir, 'p.json');
    writeFileSync(file, JSON.stringify({ descripcion: 'prueba', extraido_el: 'x', metodo: 'x', meses: [entry('2030-10', '1240')] }));
    const xbytes = xlsx('Régimen_clase', MODERNA);
    const calls: string[] = [];
    const fetchImpl = (async (url: string) => {
      calls.push(url);
      if (url.includes('EST24')) return new Response(page('203011'), { status: 200 });
      return new Response(xbytes, { status: 200 });
    }) as unknown as typeof fetch;
    const s = await fetchPensiones('media-total', { file, fetchImpl });
    expect(s.observations.map((o) => [o.period, o.valueNumeric])).toEqual([['2030-10', 1240], ['2030-11', 1250]]);
    expect(calls).toHaveLength(2);
    expect(s.sourceUrl).toContain('REG203011.xlsx');

    calls.length = 0;
    const nada = (async (url: string) => { calls.push(url); return new Response(page('203010'), { status: 200 }); }) as unknown as typeof fetch;
    const s2 = await fetchPensiones('media-total', { file, fetchImpl: nada });
    expect(s2.observations).toHaveLength(1);
    expect(calls).toHaveLength(1);
  });

  test('conector: falla con un mensaje claro si el Excel dice ser de otro mes', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'ag-pensiones-'));
    const file = join(dir, 'p.json');
    writeFileSync(file, JSON.stringify({ descripcion: 'prueba', extraido_el: 'x', metodo: 'x', meses: [entry('2030-10', '1240')] }));
    const fetchImpl = (async (url: string) => new Response(url.includes('EST24') ? page('203012') : xlsx('Régimen_clase', MODERNA), { status: 200 })) as unknown as typeof fetch;
    await expect(fetchPensiones('media-total', { file, fetchImpl })).rejects.toThrow(/dice ser de 2030-11/);
  });
});
