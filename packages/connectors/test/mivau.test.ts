// Pruebas del lector de Excel antiguo (.xls) y del conector del Ministerio de Vivienda.
// El fichero .xls de prueba se FABRICA aquí (contenedor CFB + registros BIFF8): no se usan ficheros de terceros.
import { describe, expect, test } from 'vitest';
import { combineMivau, decodeRk, parseMivauTable, readFirstSheet, type CellValue, type FetchedMivauTable } from '../src/index.ts';

// ----------------------------------------------------------------------------------- fabricante de .xls mínimo
const u16 = (n: number) => [n & 0xff, (n >> 8) & 0xff];
const u32 = (n: number) => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >>> 24) & 0xff];
const f64 = (x: number) => [...new Uint8Array(new Float64Array([x]).buffer)];
const rec = (type: number, data: number[]) => [...u16(type), ...u16(data.length), ...data];
const latin = (s: string) => [...s].map((c) => c.charCodeAt(0));

function buildXls(): Uint8Array {
  // SST con 3 textos; el tercero («TOTAL NACIONAL») se parte entre SST y CONTINUE (que repite el byte de opciones).
  const s1 = [...u16(3), 0, ...latin('Ago')];
  const s2 = [...u16(5), 1, ...[...'Señor'].flatMap((c) => u16(c.charCodeAt(0)))]; // texto en UTF-16
  const s3head = [...u16(14), 0, ...latin('TOTAL ')];
  const sst = rec(0x00fc, [...u32(3), ...u32(3), ...s1, ...s2, ...s3head]);
  const cont = rec(0x003c, [0, ...latin('NACIONAL')]);
  const sheetName = latin('Tabla');
  const globals = [...rec(0x0809, new Array(16).fill(0)), ...sst, ...cont, ...rec(0x0085, [...u32(0), 0, 0, sheetName.length, 0, ...sheetName]), ...rec(0x000a, [])];
  const rk = (v: number) => (v << 2) | 2; // entero codificado en RK
  const sheet = [
    ...rec(0x0809, new Array(16).fill(0)),
    ...rec(0x00fd, [...u16(0), ...u16(0), ...u16(0), ...u32(0)]), // A1 = «Ago»
    ...rec(0x00fd, [...u16(0), ...u16(1), ...u16(0), ...u32(1)]), // B1 = «Señor»
    ...rec(0x00fd, [...u16(1), ...u16(0), ...u16(0), ...u32(2)]), // A2 = «TOTAL NACIONAL»
    ...rec(0x0203, [...u16(1), ...u16(1), ...u16(0), ...f64(1234.5)]), // B2 = 1234,5
    ...rec(0x027e, [...u16(1), ...u16(2), ...u16(0), ...u32(rk(42))]), // C2 = 42
    ...rec(0x00bd, [...u16(2), ...u16(0), ...u16(0), ...u32(rk(7)), ...u16(0), ...u32(rk(-3)), ...u16(1)]), // A3:B3 = 7, -3
    ...rec(0x000a, []),
  ];
  let stream = [...globals, ...sheet];
  // Relleno con un registro inocuo para superar 4096 bytes y no usar el «mini stream».
  stream = [...stream, ...rec(0x0868, new Array(4200).fill(0))];

  const SS = 512;
  const nData = Math.ceil(stream.length / SS);
  const header = new Array(512).fill(0);
  [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1].forEach((b, i) => (header[i] = b));
  const put = (off: number, bytes: number[]) => bytes.forEach((b, i) => (header[off + i] = b));
  put(0x18, u16(0x3e)); put(0x1a, u16(3)); put(0x1c, u16(0xfffe)); put(0x1e, u16(9)); put(0x20, u16(6));
  put(0x2c, u32(1)); put(0x30, u32(1)); put(0x38, u32(4096)); put(0x3c, u32(0xfffffffe)); put(0x44, u32(0xfffffffe));
  put(0x4c, u32(0)); // DIFAT[0] = sector 0 (FAT)
  for (let i = 1; i < 109; i++) put(0x4c + i * 4, u32(0xffffffff));
  const fat: number[] = [0xfffffffd, 0xfffffffe];
  for (let i = 0; i < nData; i++) fat.push(i === nData - 1 ? 0xfffffffe : 3 + i);
  while (fat.length < SS / 4) fat.push(0xffffffff);
  const dirEntry = (name: string, type: number, start: number, size: number) => {
    const e = new Array(128).fill(0);
    [...name].forEach((c, i) => { e[i * 2] = c.charCodeAt(0); });
    const nl = (name.length + 1) * 2;
    e[0x40] = nl & 0xff; e[0x41] = nl >> 8; e[0x42] = type;
    u32(0xffffffff).forEach((b, i) => { e[0x44 + i] = b; e[0x48 + i] = b; e[0x4c + i] = b; });
    u32(start).forEach((b, i) => (e[0x74 + i] = b));
    u32(size).forEach((b, i) => (e[0x78 + i] = b));
    return e;
  };
  const dir = [...dirEntry('Root Entry', 5, 0xfffffffe, 0), ...dirEntry('Workbook', 2, 2, stream.length), ...new Array(256).fill(0)];
  const data = [...stream, ...new Array(nData * SS - stream.length).fill(0)];
  return new Uint8Array([...header, ...fat.flatMap(u32), ...dir, ...data]);
}

describe('lector de .xls', () => {
  test('lee textos (incluido uno partido entre SST y CONTINUE y otro en UTF-16) y números NUMBER, RK y MULRK', () => {
    const { name, cells } = readFirstSheet(buildXls());
    expect(name).toBe('Tabla');
    expect(Object.fromEntries(cells)).toEqual({ '0,0': 'Ago', '0,1': 'Señor', '1,0': 'TOTAL NACIONAL', '1,1': 1234.5, '1,2': 42, '2,0': 7, '2,1': -3 });
  });
  test('rechaza lo que no es un .xls', () => {
    expect(() => readFirstSheet(new Uint8Array(600))).toThrow(/Excel antiguo/);
  });
  test('números RK: entero, entero entre 100 y decimal', () => {
    expect(decodeRk((1234 << 2) | 2)).toBe(1234);
    expect(decodeRk((1234 << 2) | 3)).toBe(12.34);
    const b = new DataView(new ArrayBuffer(8));
    b.setFloat64(0, 2.5, true);
    expect(decodeRk(b.getUint32(4, true))).toBe(2.5);
  });
});

// ----------------------------------------------------------------------------------- tabla del boletín
function table(code: string, title: string, months: string[], values: (number | null)[]): Map<string, CellValue> {
  const m = new Map<string, CellValue>();
  m.set('6,1', title);
  m.set('7,1', 'Series mensuales.');
  m.set('10,2', '2025 por meses');
  months.forEach((mo, i) => { m.set(`11,${2 + i}`, mo); if (i === 12) m.set(`10,${2 + i}`, '2026 por meses'); });
  m.set('12,1', 'TOTAL NACIONAL');
  values.forEach((v, i) => { if (v !== null) m.set(`12,${2 + i}`, v); });
  m.set('13,1', 'Andalucía');
  m.set('13,2', 999999);
  return m;
}
const MESES = ['Ene.', 'Feb.', 'Mar.', 'Abr', 'May.', 'Jun.', 'Jul. ', 'Agos.', 'Sep.', 'Oct.', 'Nov.', 'Dic.', 'Ene.', 'Feb.'];

describe('conector del Ministerio de Vivienda', () => {
  const libres = table('32101000', 'Tabla 3.2. Vivienda libre. Número de viviendas libres terminadas.', MESES, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, null]);
  const protegidas = table('31205000', 'Tabla 1.6. Número de calificaciones definitivas. Planes estatales y autonómicos.', MESES, [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140]);

  test('extrae solo la fila TOTAL NACIONAL, con los meses escritos de varias formas y el cambio de año', () => {
    const t = parseMivauTable('32101000', libres);
    expect(t.points.map((p) => `${p.year}-${p.month}=${p.value}`)).toEqual([
      '2025-1=1', '2025-2=2', '2025-3=3', '2025-4=4', '2025-5=5', '2025-6=6', '2025-7=7', '2025-8=8', '2025-9=9', '2025-10=10', '2025-11=11', '2025-12=12', '2026-1=13',
    ]);
  });
  test('rechaza una tabla cuyo título ya no es el esperado o con meses que faltan', () => {
    expect(() => parseMivauTable('32101000', protegidas)).toThrow(/título esperado/);
    const hueco = table('31205000', 'Número de calificaciones definitivas. Planes estatales y autonómicos.', MESES.filter((m) => m !== 'Agos.'), [1, 2, 3]);
    hueco.set('12,9', 5); // tras quitar agosto, julio y septiembre quedan seguidos en columnas pero no en meses
    expect(() => parseMivauTable('31205000', hueco)).toThrow(/no consecutivos/);
  });
  test('la suma solo cubre los meses que existen en todas las tablas; conserva los sumandos; estado «estimado»', () => {
    const wrap = (code: string, cells: Map<string, CellValue>): FetchedMivauTable => ({ table: parseMivauTable(code, cells), url: `https://x.invalid/${code}.xls`, sha256: code, fetchedAt: '2026-12-01T00:00:00Z' });
    const s = combineMivau([wrap('32101000', libres), wrap('31205000', protegidas)], '2025-11-01');
    expect(s.observations.map((o) => [o.period, o.valueNumeric, o.valueOriginal, o.dataStatus])).toEqual([
      ['2025-11', 121, '11 + 110', 'estimado'],
      ['2025-12', 132, '12 + 120', 'estimado'],
      ['2026-01', 143, '13 + 130', 'estimado'],
    ]);
    expect(s.sourceSeriesCode).toBe('32101000+31205000');
    expect(s.unit).toBe('viviendas');
  });
});
