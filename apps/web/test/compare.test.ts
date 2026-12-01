// Pruebas del comparador PP–Vox (Fase 12). Datos FICTICIOS, solo aquí.
import { describe, expect, test } from 'vitest';
import { compareRows, partyList, partySummary } from '../src/lib/compare.ts';

const it = (id: string, cat: string, parties: string, status = 'no_evaluable') => ({ id, category_id: cat, parties, evaluation_status: status, responsibility: 'electoral' });
const items = [
  it('a', 'vivienda', 'PP'), it('b', 'vivienda', 'VOX'), it('c', 'vivienda', 'PP, VOX'),
  it('d', 'fiscalidad', 'PP', 'cumplido'), it('e', 'fiscalidad', 'PP'), it('f', 'inmigracion', 'VOX'),
];
const cats = [{ id: 'vivienda', name: 'Vivienda' }, { id: 'sanidad', name: 'Sanidad' }, { id: 'fiscalidad', name: 'Fiscalidad' }, { id: 'inmigracion', name: 'Inmigración' }];

describe('comparador', () => {
  test('partidos en orden alfabético, sin preferencia', () => {
    expect(partyList([it('x', 'vivienda', 'VOX'), it('y', 'vivienda', 'PP')])).toEqual(['PP', 'VOX']);
  });
  test('cada compromiso va solo a la columna de su partido; los compartidos, a «de los dos»; áreas sin compromisos fuera', () => {
    const rows = compareRows(items, cats);
    expect(rows.map((r) => r.categoryId)).toEqual(['vivienda', 'fiscalidad', 'inmigracion']);
    const viv = rows[0]!;
    expect(viv.byParty['PP']!.map((i) => i.id)).toEqual(['a']);
    expect(viv.byParty['VOX']!.map((i) => i.id)).toEqual(['b']);
    expect(viv.shared.map((i) => i.id)).toEqual(['c']);
    expect(rows[1]!.byParty['VOX']).toEqual([]);
  });
  test('nunca agrupa automáticamente compromisos parecidos de partidos distintos', () => {
    const rows = compareRows([it('p', 'fiscalidad', 'PP'), it('v', 'fiscalidad', 'VOX')], cats);
    expect(rows[0]!.shared).toEqual([]);
  });
  test('resumen por partido: los compartidos cuentan para los dos', () => {
    expect(partySummary(items)).toEqual([
      { party: 'PP', total: 4, own: 3, shared: 1, areas: 2, counts: [{ status: 'cumplido', n: 1 }, { status: 'no_evaluable', n: 3 }] },
      { party: 'VOX', total: 3, own: 2, shared: 1, areas: 2, counts: [{ status: 'no_evaluable', n: 3 }] },
    ]);
  });
});
