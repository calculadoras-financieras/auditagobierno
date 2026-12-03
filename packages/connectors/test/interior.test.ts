// Llegadas irregulares (Ministerio del Interior): lectura de los informes, comprobaciones y series derivadas.
import { describe, expect, test } from 'vitest';
import { checkReportSums, extractNotes, interiorSeriesFromFile, parseInteriorReport, yearTotals, type InteriorInforme } from '../src/interior.ts';

// Extracto con la misma disposición que pdftotext -layout del informe a 30-11-2026 (cifras reales de ese informe).
const SECTION = (title: string, a: string, b: string) => `${title}\n\n DATOS ACUMULADOS PROVISIONALES DESDE EL 1 ENERO AL 30 DE NOVIEMBRE 2026 COMPARADOS CON EL MISMO PERÍODO DE 2025\n\n            2026  2025 \n\n${a}             ${b}\n\n+1\n`;
const REPORT = ` INFORME QUINCENAL | MINISTERIO DEL INTERIOR\n\nINMIGRACIÓN IRREGULAR 2026\n\n   DATOS ACUMULADOS DEL 1 ENERO AL 30 DE NOVIEMBRE\n`
  + SECTION('TOTAL INMIGRANTES LLEGADOS A ESPAÑA POR VÍA MARÍTIMA Y TERRESTRE', '49.410', '34.251')
  + SECTION('         TOTAL INMIGRANTES LLEGADOS A ESPAÑA POR VÍA MARÍTIMA', '44.612', '30.691')
  + SECTION('  INMIGRANTES LLEGADOS A LA PENÍNSULA Y BALEARES POR VÍA MARÍTIMA', '15.505', '13.855')
  + SECTION('            INMIGRANTES LLEGADOS A CANARIAS POR VÍA MARÍTIMA', '29.081', '16.807')
  + SECTION('              INMIGRANTES LLEGADOS A CEUTA POR VÍA MARÍTIMA', '2', '4')
  + SECTION('             INMIGRANTES LLEGADOS A MELILLA POR VÍA MARÍTIMA', '24', '25')
  + SECTION('   TOTAL INMIGRANTES LLEGADOS A CEUTA Y MELILLA POR VÍA TERRESTRE', '4.798', '3.560')
  + SECTION('        TOTAL INMIGRANTES LLEGADOS A CEUTA POR VÍA TERRESTRE', '4.078*', '3.269')
  + SECTION('        TOTAL INMIGRANTES LLEGADOS A MELILLA POR VÍA TERRESTRE', '720', '291');

const inf = (anio: number, corte: string, total: [string, string], fiable = true): InteriorInforme => ({
  archivo: `informe-${corte}.pdf`, sha256: 'a'.repeat(64), anio, corte, total, maritima: ['0', '0'], terrestre: ['0', '0'], canarias: ['0', '0'],
  peninsula_baleares: ['0', '0'], ceuta_melilla_mar: ['0', '0'], columna_anterior_fiable: fiable, notas: [],
});

describe('informes de llegadas irregulares', () => {
  test('lee la fecha final y cada sección por su título, también con asterisco', () => {
    const r = parseInteriorReport(REPORT);
    expect(r.corte).toBe('2026-11-30');
    expect(r.values.total).toEqual(['49.410', '34.251']);
    expect(r.values.maritima).toEqual(['44.612', '30.691']);
    expect(r.values.ceuta_tierra).toEqual(['4.078', '3.269']);
    expect(checkReportSums(r)).toEqual([]);
  });
  test('detecta cifras que no suman y nunca adivina una sección que falta', () => {
    const bad = parseInteriorReport(REPORT.replace('15.505', '15.545'));
    expect(checkReportSums(bad).map((f) => f.col)).toEqual([0]);
    expect(() => parseInteriorReport(REPORT.replace(/.*CANARIAS.*\n/, ''))).toThrow(/canarias/);
  });
  test('conserva las notas del Ministerio, aunque ocupen dos líneas', () => {
    expect(extractNotes('2026\n*Durante los días 30 y 31 de julio se estima que accedieron\nregresado a Marruecos.\n2025')).toEqual([
      'Durante los días 30 y 31 de julio se estima que accedieron regresado a Marruecos.',
    ]);
  });
  test('cada año usa la cifra más reciente, salvo si la columna del informe tiene una errata', () => {
    const t = yearTotals([inf(2024, '2024-12-31', ['63.970', '56.852']), inf(2025, '2025-12-31', ['36.775', '64.019']), inf(2023, '2023-12-31', ['56.852', '99.999'], false)]);
    expect(t.get(2024)!.value).toBe('64.019');
    expect(t.get(2025)!.value).toBe('36.775');
    expect(t.get(2022)).toBeUndefined(); // la única fuente de 2022 era una columna con errata
  });
  test('últimos 12 meses: acumulado + total del año anterior − acumulado del año anterior', () => {
    const file = JSON.stringify({ descripcion: 'x', extraido_el: 'x', metodo: 'x', revisiones: [], erratas: [],
      informes: [inf(2025, '2025-12-31', ['36.775', '64.019']), inf(2026, '2026-11-30', ['49.410', '34.251']), inf(2026, '2026-11-15', ['48.000', '33.000'])] });
    const s = interiorSeriesFromFile(file, 'llegadas-12-meses');
    expect(s.observations.map((o) => [o.period, o.valueNumeric])).toEqual([['2024-12', 64019], ['2025-12', 36775], ['2026-11', 51934]]);
    expect(s.observations.every((o) => o.dataStatus === 'provisional')).toBe(true);
    const a = interiorSeriesFromFile(file, 'llegadas-anual');
    expect(a.observations.map((o) => [o.period, o.valueNumeric])).toEqual([['2024', 64019], ['2025', 36775]]);
  });
});
