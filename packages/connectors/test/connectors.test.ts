// Pruebas de los conectores con respuestas REALES grabadas de las APIs oficiales el 30-11-2026
// (carpeta fixtures/). No hacen llamadas a Internet.
import { describe, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CATALOG, ConnectorError, eurostatSeriesCode, fetchBoeSumario, fetchCatalogEntry, fetchText, fromEurostat, fromIne,
  parseBoeSumario, parseEurostat, parseIneSeries, USER_AGENT,
} from '../src/index.ts';

const fx = (name: string) => readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'fixtures', name), 'utf8');
const json = (name: string) => JSON.parse(fx(name)) as unknown;
const meta = { sourceUrl: 'https://test.invalid', fetchedAt: '2026-11-30T00:00:00Z', payloadSha256: 'x' };

/** fetch simulado que devuelve respuestas en orden. */
function fakeFetch(...responses: Array<{ status: number; body: string } | Error>) {
  const queue = [...responses];
  return vi.fn(async () => {
    const next = queue.shift();
    if (!next) throw new Error('sin más respuestas');
    if (next instanceof Error) throw next;
    return new Response(next.body, { status: next.status });
  }) as unknown as typeof fetch;
}
const noSleep = async () => {};

describe('Periodos', () => {
  test('INE: meses, trimestres, semestres y años', () => {
    expect(fromIne(2026, 'M02')).toEqual({ period: '2026-02', periodStart: '2026-02-01', periodEnd: '2026-02-28' });
    expect(fromIne(2024, 'M02').periodEnd).toBe('2024-02-29'); // bisiesto
    expect(fromIne(2026, 'T3')).toEqual({ period: '2026-Q3', periodStart: '2026-07-01', periodEnd: '2026-09-30' });
    expect(fromIne(2026, 'S2').period).toBe('2026-S2');
    expect(fromIne(2026, 'A').period).toBe('2026');
  });
  test('Eurostat: formatos de tiempo', () => {
    expect(fromEurostat('2026-10').period).toBe('2026-10');
    expect(fromEurostat('2026M10').period).toBe('2026-10');
    expect(fromEurostat('2026-Q2').periodEnd).toBe('2026-06-30');
    expect(fromEurostat('2025').period).toBe('2025');
  });
  test('un periodo desconocido es un error, nunca se adivina', () => {
    expect(() => fromIne(2026, 'X9')).toThrow(/no reconocido/);
    expect(() => fromIne(2026, 'M13')).toThrow();
    expect(() => fromEurostat('2026-W40')).toThrow(/no reconocido/);
  });
});

describe('INE', () => {
  test('tasa de paro EPA (trimestral): periodos, valores y estado', () => {
    const r = parseIneSeries(json('ine-EPA452434.json'), meta);
    expect(r.sourceSeriesCode).toBe('EPA452434');
    expect(r.seriesName).toContain('Tasa de paro');
    expect(r.observations).toHaveLength(4);
    const last = r.observations.at(-1)!;
    expect(last).toMatchObject({ period: '2026-Q3', valueNumeric: 10.18, valueOriginal: '10.18', dataStatus: 'definitivo', unit: 'Tasas' });
  });
  test('IPC (mensual): el último dato se marca como "avance"', () => {
    const r = parseIneSeries(json('ine-IPC290750.json'), meta);
    const last = r.observations.at(-1)!;
    expect(last.period).toBe('2026-11');
    expect(last.dataStatus).toBe('avance');
    expect(r.observations.every((o) => o.sourceSeriesCode === 'IPC290750')).toBe(true);
  });
  test('PIB (trimestral)', () => {
    const r = parseIneSeries(json('ine-CNTR6654.json'), meta);
    expect(r.observations.map((o) => o.period)).toEqual(['2026-Q1', '2026-Q2', '2026-Q3']);
  });
  test('un dato secreto no tiene valor numérico', () => {
    const raw = { COD: 'X1', Nombre: 'Prueba', T3_Unidad: '%', Data: [{ T3_Periodo: 'M01', Anyo: 2026, Valor: 5, Secreto: true, T3_TipoDato: 'Definitivo' }] };
    const o = parseIneSeries(raw, meta).observations[0]!;
    expect(o.valueNumeric).toBeNull();
    expect(o.dataStatus).toBe('confidencial');
  });
  test('un formato inesperado se rechaza con un error claro', () => {
    expect(() => parseIneSeries({ foo: 1 }, meta)).toThrow(ConnectorError);
  });
});

describe('Eurostat', () => {
  test('paro mensual: el mes sin dato publicado NO se convierte en observación', () => {
    const r = parseEurostat(json('eurostat-une_rt_m.json'), eurostatSeriesCode('une_rt_m', { geo: 'ES' }), meta);
    // La respuesta grabada incluye 3 meses en el eje temporal pero solo 2 valores.
    expect(r.observations.map((o) => o.period)).toEqual(['2026-08', '2026-09']);
    expect(r.observations[1]!.valueNumeric).toBe(10.3);
    expect(r.sourceUpdatedAt).toBe('2026-11-24T11:00:00+0100');
  });
  test('deuda pública: la marca "p" se traduce en provisional y se conserva', () => {
    const r = parseEurostat(json('eurostat-gov_10q_ggdebt.json'), 'gov_10q_ggdebt?x', meta);
    expect(r.observations).toHaveLength(2);
    expect(r.observations[0]).toMatchObject({ period: '2026-Q1', dataStatus: 'provisional', sourceFlags: ['p'], valueNumeric: 101.4 });
  });
  test('IPCA con la nueva clasificación ECOICOP ver.2', () => {
    const r = parseEurostat(json('eurostat-prc_hicp_minr.json'), 'prc_hicp_minr?x', meta);
    expect(r.observations.map((o) => o.period)).toEqual(['2026-08', '2026-09', '2026-10']);
    expect(r.observations.every((o) => o.dataStatus === 'desconocido' && o.sourceFlags.length === 0)).toBe(true);
  });
  test('una consulta que devuelve varias series se rechaza', () => {
    const raw = json('eurostat-une_rt_m.json') as { size: number[] };
    raw.size = [1, 2, 1, 1, 1, 1, 3];
    expect(() => parseEurostat(raw, 'x', meta)).toThrow(/varias series/);
  });
  test('el código de serie es estable aunque cambie el orden de los filtros', () => {
    expect(eurostatSeriesCode('d', { geo: 'ES', unit: 'PC' })).toBe(eurostatSeriesCode('d', { unit: 'PC', geo: 'ES' }));
  });
});

describe('BOE', () => {
  test('sumario real del 28-11-2026: todas las disposiciones con identificador y enlaces', () => {
    const s = parseBoeSumario(json('boe-sumario-20261128.json'), meta);
    expect(s.fecha).toBe('2026-11-28');
    expect(s.items.length).toBeGreaterThan(50);
    const ids = new Set(s.items.map((i) => i.identificador));
    expect(ids.size).toBe(s.items.length); // sin duplicados
    for (const i of s.items) {
      expect(i.identificador).toMatch(/^BOE-[A-Z]-\d{4}-\d+$/);
      expect(i.titulo.length).toBeGreaterThan(0);
      expect(i.urlPdf).toMatch(/^https:\/\/www\.boe\.es\//);
    }
    const first = s.items.find((i) => i.identificador === 'BOE-A-2026-25020');
    expect(first).toMatchObject({ seccionCodigo: '1', epigrafe: 'Medidas urgentes' });
  });
  test('un día sin BOE (404) devuelve null, no un error', async () => {
    const f = fakeFetch({ status: 404, body: fx('boe-sumario-20261129-404.xml') });
    await expect(fetchBoeSumario('2026-11-29', { fetchImpl: f })).resolves.toBeNull();
  });
  test('fecha no válida', () => {
    expect(() => parseBoeSumario({ data: { sumario: { metadatos: { fecha_publicacion: '28-11' } } } }, meta)).toThrow();
  });
});

describe('HTTP: identificación, reintentos y huella', () => {
  test('se identifica sin la palabra "Bot" (el INE la bloquea) e incluye la URL del proyecto', () => {
    expect(USER_AGENT).not.toMatch(/bot/i);
    expect(USER_AGENT).toContain('github.com/calculadoras-financieras/auditagobierno');
  });
  test('reintenta ante error 503 y de red, y calcula la huella SHA-256', async () => {
    const f = fakeFetch(new Error('ECONNRESET'), { status: 503, body: '' }, { status: 200, body: 'hola' });
    const r = await fetchText('test', 'https://x.invalid', { fetchImpl: f, sleep: noSleep });
    expect(f).toHaveBeenCalledTimes(3);
    expect(r.sha256).toBe('b221d9dbb083a7f33428d7c2a3c3198ae925614d70210e28716ccaa7cd4ddb79');
  });
  test('no reintenta un 403 (bloqueo): falla enseguida', async () => {
    const f = fakeFetch({ status: 403, body: '' }, { status: 200, body: 'no debería llegar' });
    await expect(fetchText('test', 'https://x.invalid', { fetchImpl: f, sleep: noSleep })).rejects.toThrow(/HTTP 403/);
    expect(f).toHaveBeenCalledTimes(1);
  });
  test('deja de reintentar tras el máximo configurado', async () => {
    const f = fakeFetch({ status: 500, body: '' }, { status: 500, body: '' }, { status: 500, body: '' });
    await expect(fetchText('test', 'https://x.invalid', { fetchImpl: f, sleep: noSleep, retries: 2 })).rejects.toThrow(/HTTP 500/);
    expect(f).toHaveBeenCalledTimes(3);
  });
});

describe('Catálogo', () => {
  test('ids únicos, una sola serie por entrada y página de fuente oficial', () => {
    expect(new Set(CATALOG.map((c) => c.id)).size).toBe(CATALOG.length);
    for (const c of CATALOG) {
      expect(c.sourcePage).toMatch(/^https:\/\/(www\.ine\.es|ec\.europa\.eu|boletinestadistico\.transportes\.gob\.es|datos\.gob\.es|www\.sanidad\.gob\.es|www\.seg-social\.es|www\.interior\.gob\.es)\//);
      expect(c.methodologyUrl).toMatch(/^https:\/\/(www\.ine\.es|ec\.europa\.eu|www\.mivau\.gob\.es|www\.seg-social\.es|datos\.gob\.es|www\.boe\.es|www\.interior\.gob\.es)\//);
      expect(c.notes.length).toBeGreaterThan(10);
      // El conector corresponde al organismo (nunca se atribuye a un organismo la serie de otro).
      // Excepción documentada: los visados de obra se leen del mismo CDN del boletín (conector mivau) pero son del Ministerio de Transportes.
      const expected = 'visados' in c.source ? 'Ministerio de Transportes' : { ine: 'INE', eurostat: 'Eurostat', mivau: 'Ministerio de Vivienda', segsocial: 'Seguridad Social', sepe: 'SEPE', sanidad: 'Ministerio de Sanidad', interior: 'Ministerio del Interior' }[c.connector];
      expect(expected).toBe(c.organism);
    }
  });
  test('cada entrada se descarga con su conector', async () => {
    const ine = CATALOG.find((c) => c.connector === 'ine')!;
    const f = fakeFetch({ status: 200, body: fx('ine-IPC290750.json') });
    const r = await fetchCatalogEntry(ine, 3, f);
    expect(r.connector).toBe('ine');
    expect(String((f as unknown as { mock: { calls: unknown[][] } }).mock.calls[0]![0])).toContain('nult=3');
  });
});

// ── Seguridad Social y SEPE (datos FICTICIOS con el formato real de los ficheros) ──
import { parseSegSocialAfiliados, parseSepeParo } from '../src/index.ts';
describe('Seguridad Social: afiliados medios', () => {
  const meta = { sourceUrl: 'https://w6.seg-social.es/x', fetchedAt: '2026-12-02T00:00:00Z', payloadSha256: 'a'.repeat(64) };
  const csv = ['"Afiliados medios por Período, País, Régimen y Sexo"', '', '"Período";"País";"TOTAL REGIMEN TOTAL SEXO";"TOTAL REGIMEN No consta"',
    '"202609";"TOTAL";1000.40;0', '"202609";"724. España";800.10;0', '"202609";"882. Samoa";5;0', '"202610";"TOTAL";1100.60;0', '"202610";"724. España";850;0'].join('\r\n');
  test('total y extranjeros (total menos España), redondeados a la unidad y con el original', () => {
    const t = parseSegSocialAfiliados(csv, 'total', meta);
    expect(t.observations.map((o) => [o.period, o.valueNumeric, o.valueOriginal])).toEqual([['2026-09', 1000, '1000.40'], ['2026-10', 1101, '1100.60']]);
    const e = parseSegSocialAfiliados(csv, 'extranjeros', meta);
    expect(e.observations.map((o) => o.valueNumeric)).toEqual([200, 251]);
  });
  test('rechaza un formato distinto', () => {
    expect(() => parseSegSocialAfiliados('"Otra tabla"\r\n"a";"b"', 'total', meta)).toThrow(/Título inesperado/);
  });
  test('autónomos: suma exacta de las columnas del RETA (general + SETA) en la fila TOTAL', () => {
    const csv2 = ['"Afiliados medios por Período, País, Régimen y Sexo"', '', '"Período";"País";"TOTAL REGIMEN TOTAL SEXO";"TOTAL REGIMEN No consta";"RÉGIMEN ESPECIAL TRABAJADORES AUTÓNOMOS(NO SETA) TOTAL SEXO";"RÉGIMEN ESPECIAL TRABAJADORES AUTÓNOMOS(SETA) TOTAL SEXO"',
      '"202610";"TOTAL";1000;0;300.40;20.20', '"202610";"724. España";800;0;250;15'].join('\r\n');
    const a = parseSegSocialAfiliados(csv2, 'autonomos', meta);
    expect(a.observations.map((o) => [o.period, o.valueNumeric, o.valueOriginal])).toEqual([['2026-10', 321, '300.40 + 20.20']]);
    expect(() => parseSegSocialAfiliados(csv, 'autonomos', meta)).toThrow(/RETA/);
  });
});
describe('SEPE: paro registrado', () => {
  const meta = { sourceUrl: 'https://sede.sepe.gob.es/x', fetchedAt: '2026-12-02T00:00:00Z', payloadSha256: 'b'.repeat(64) };
  const csv = [';;;;PARO REGISTRADO POR MUNICIPIOS;;', 'Código mes ;mes;Código de CA;Comunidad Autónoma;Codigo Provincia;Provincia;Codigo Municipio; Municipio;total Paro Registrado;Paro hombre',
    '202609;Septiembre de 2026;1;A;4;B;04001;X;65;0', '202609;Septiembre de 2026;1;A;4;B;04002;Y;<5;0', '202610;Octubre de 2026;1;A;4;B;04001;X;60;0', '202610;Octubre de 2026;1;A;4;B;04002;Y;7;0'].join('\r\n');
  test('suma los municipios y anota cuántos tienen «<5»', () => {
    const o = parseSepeParo(csv, meta);
    expect(o.map((x) => [x.period, x.valueNumeric, x.sourceFlags[0]])).toEqual([['2026-09', 65, 'municipios_<5:1'], ['2026-10', 67, 'municipios_<5:0']]);
  });
  test('rechaza valores no reconocidos', () => {
    expect(() => parseSepeParo(csv.replace(';65;', ';abc;'), meta)).toThrow(/no reconocido/);
  });
});

// ── Ministerio de Sanidad: lista de espera quirúrgica (texto FICTICIO con la forma de los informes) ──
import { esNumber, parseSisleTotals, sanidadSeriesFromFile } from '../src/index.ts';
describe('Sanidad: listas de espera', () => {
  const page = (total: string) => ['SITUACIÓN DE LA LISTA DE ESPERA QUIRÚRGICA EN EL SNS', 'Distribución por especialidades', 'Oftalmología 1.000 10 1,00 5,0 50 1', total, 'Fuente: ficticia'].join('\n');
  test('números en formato español', () => {
    expect(esNumber('853.740')).toBe(853740);
    expect(esNumber('-2.952')).toBe(-2952);
    expect(esNumber('118,6')).toBe(118.6);
    expect(() => esNumber('12a')).toThrow();
  });
  test('fila TOTAL con una o dos diferencias y tiempo con decimales', () => {
    expect(parseSisleTotals(page('TOTAL 500.000 -1.000 10,50 20,1 100 -3'))).toMatchObject({ pacientes: '500.000', diferencias_pacientes: ['-1.000'], tasa_por_1000: '10,50', porcentaje_mas_6_meses: '20,1', tiempo_medio_dias: '100', diferencia_tiempo: '-3' });
    expect(parseSisleTotals(page('TOTAL 500.000 1.000 -2.000 10,50 20,1 99,5 -2,4'))).toMatchObject({ diferencias_pacientes: ['1.000', '-2.000'], tiempo_medio_dias: '99,5' });
  });
  test('rechaza páginas o filas inesperadas', () => {
    expect(() => parseSisleTotals('Otra tabla\nTOTAL 1 2 3')).toThrow(/no es la tabla/);
    expect(() => parseSisleTotals(page('TOTAL 500.000 10,50 20,1 100'))).toThrow(/forma inesperada/);
    expect(() => parseSisleTotals(page('TOTAL 500.000 1 10,50 120,1 100 1'))).toThrow(/Porcentaje/);
  });
  test('del fichero de datos a la serie semestral, con fuente y página en cada dato', () => {
    const file = JSON.stringify({ descripcion: 'x', extraido_el: '2030-01-01', metodo: 'x', informes: [
      { corte: '2030-12-31', url: 'https://www.sanidad.gob.es/b.pdf', pagina: 3, sha256: 'b'.repeat(64), nota: null, pacientes: '510.000', tasa_por_1000: '10,6', porcentaje_mas_6_meses: '21,0', tiempo_medio_dias: '101' },
      { corte: '2030-06-30', url: 'https://www.sanidad.gob.es/a.pdf', pagina: 3, sha256: 'a'.repeat(64), nota: 'rectificado', pacientes: '500.000', tasa_por_1000: '10,5', porcentaje_mas_6_meses: '20,1', tiempo_medio_dias: '99,5' },
    ] });
    const s = sanidadSeriesFromFile(file, 'leq-tiempo-medio', '2030-02-01T00:00:00Z');
    expect(s.observations.map((o) => [o.period, o.periodEnd, o.valueNumeric, o.valueOriginal])).toEqual([['2030-S1', '2030-06-30', 99.5, '99,5'], ['2030-S2', '2030-12-31', 101, '101']]);
    expect(s.observations[0]!.sourceFlags).toContain('pagina:3');
    expect(s.observations[0]!.sourceFlags).toContain('nota:rectificado');
    expect(() => sanidadSeriesFromFile(file.replace('2030-06-30', '2030-05-31'), 'leq-pacientes')).toThrow();
  });
});

// ── Visados de dirección de obra (celdas FICTICIAS con la forma de la tabla 09010600) ──
import { parseVisados, visadosSeries } from '../src/visados.ts';
describe('Visados de obra', () => {
  const build = (rows: (string | number)[][]) => {
    const m = new Map<string, string | number>();
    m.set('1,0', '6.- VISADOS DE DIRECCIÓN DE OBRA. OBRA NUEVA, AMPLIACIÓN Y/O REFORMA DE EDIFICIOS');
    m.set('5,0', 'TOTAL NACIONAL');
    rows.forEach((r, i) => r.forEach((v, c) => { if (v !== '') m.set(`${7 + i},${c}`, v); }));
    return m;
  };
  // total = nueva + ampliación + reforma; nueva = destino1 + destino2 + destino3
  const ok = [[2031, '', '', 30, 20, 5, 15, 0, 2, 8], [2031, '', 'Feb', 16, 11, 3, 8, 0, 1, 4], ['', '', 'Ene', 14, 9, 2, 7, 0, 1, 4]];
  test('lee los meses en orden y valida las sumas', () => {
    const rows = parseVisados(build(ok));
    expect(rows.map((r) => [r.year, r.month, r.cols[3], r.cols[4]])).toEqual([[2031, 1, 14, 9], [2031, 2, 16, 11]]);
    const s = visadosSeries(rows, 'obra-nueva', { sourceUrl: 'https://x.invalid', fetchedAt: 't', payloadSha256: 'a'.repeat(64) });
    expect(s.observations.map((o) => [o.period, o.valueNumeric])).toEqual([['2031-01', 9], ['2031-02', 11]]);
  });
  test('falla si las sumas no cuadran (la tabla ha cambiado)', () => {
    const bad = ok.map((r) => [...r]); bad[1]![4] = 12;
    expect(() => parseVisados(build(bad))).toThrow(/no cuadran/);
  });
  test('falla si el título no es el esperado', () => {
    const m = build(ok); m.set('1,0', 'Otra tabla');
    expect(() => parseVisados(m)).toThrow(/título/);
  });
});

// ── Referencias del Consejo de Ministros (HTML FICTICIO con la estructura real) ──
import { cmItemType, htmlText, parseCmIndex, parseCmReference } from '../src/moncloa.ts';
describe('La Moncloa: referencias', () => {
  const url = 'https://www.lamoncloa.gob.es/consejodeministros/referencias/Paginas/2031/20310114-referencia-rueda-de-prensa-ministros.aspx';
  const html = `<html><section><h2>SUMARIO</h2><h3>Vivienda y Agenda Urbana</h3><div><ul>
    <li>ANTEPROYECTO DE LEY ficticio del suelo.</li><li>ACUERDO por el que se autoriza algo ficticio por importe de 1.000 euros.</li></ul></div>
    <h3>Hacienda</h3><div><ul><li>REAL DECRETO-LEY ficticio de medidas fiscales que modifica la Ley 99/2030.</li><li>A CUERDO con errata ficticia.</li></ul></div>
    <h2>Desarrollo</h2><h3>Otra cosa</h3><ul><li>No debe leerse</li></ul></section></html>`;
  test('lee ministerio, tipo y título solo del sumario', () => {
    const r = parseCmReference(html, url);
    expect(r.date).toBe('2031-01-14');
    expect(r.items.map((i) => [i.ministry, i.type])).toEqual([
      ['Vivienda y Agenda Urbana', 'anteproyecto_ley'], ['Vivienda y Agenda Urbana', 'acuerdo'], ['Hacienda', 'real_decreto_ley'], ['Hacienda', 'acuerdo'],
    ]);
  });
  test('tipos, entidades e índice', () => {
    expect(cmItemType('PROYECTO DE LEY Orgánica ficticia')).toBe('proyecto_ley');
    expect(cmItemType('Real Decreto por el que…')).toBe('real_decreto');
    expect(htmlText('Econom&iacute;a &amp; m&aacute;s&nbsp;<b>x</b>')).toBe('Economía & más x');
    expect(parseCmIndex('<a href="/consejodeministros/referencias/Paginas/2031/20310107-referencia-rueda-de-prensa-ministros.aspx">a</a><a href="/consejodeministros/referencias/Paginas/2031/20310114-referencia-rueda-de-prensa-ministros.aspx">b</a>'))
      .toEqual([url, url.replace('20310114', '20310107')]);
  });
  test('rechaza páginas sin sumario', () => {
    expect(() => parseCmReference('<html>nada</html>', url)).toThrow(/SUMARIO/);
  });
});
