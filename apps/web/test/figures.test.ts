// Regla de «Promesas con fecha o cifra» (M-042). Textos FICTICIOS, solo aquí.
import { describe, expect, test } from 'vitest';
import { featured, figureOf } from '../src/lib/figures.ts';

describe('figureOf', () => {
  test.each([
    ['Resolver el trámite en menos de 24 horas', '24 horas', 1],
    ['Resolver en un máximo de siete días', '7 días', 7],
    ['Aprobarlo en los primeros cien días', '100 días', 100],
    ['Revisarlo en seis meses', '6 meses', 180],
    ['Hacerlo en un mes', '1 mes', 30],
    ['Gratuita al final de la legislatura', 'Esta legislatura', 1460],
    ['Reducir cargas antes de 2029 un 25 %', 'Antes de 2029', 12029],
    ['Cuota de cero euros y desde 50 euros por encima', '0 €', null],
    ['IVA del 0 % en la compra', '0 %', null],
    ['Bajar el IVA del 10 % al 4 %', 'Del 10 % al 4 %', null],
    ['Construir un millón de casas', '1 millón', null],
    ['Multa de 3.000 euros', '3.000 €', null],
  ])('%s → %s', (text, big, days) => expect(figureOf(text)).toEqual({ big, days }));

  test.each([
    'Escuela gratuita de 0 a 3 años', 'Ayudas a menores de 40 años', 'Investigar la crisis de 2021', 'Auditar la actividad desde 2018',
    'Atención las 24 horas', 'Sin cargos en los cinco años anteriores', 'Ayudas a municipios de menos de 250 habitantes', 'Bajar los impuestos',
  ])('no cuenta: %s', (text) => expect(figureOf(text)).toBeNull());
});

describe('featured', () => {
  const it = (public_code: string, normalized_text: string, category_id: string) => ({ public_code, normalized_text, category_id });
  const pp = [it('PP-1', 'IVA del 4 %', 'fis'), it('PP-2', 'En 6 meses', 'adm'), it('PP-3', 'En 3 meses', 'adm'), it('PP-4', 'En 48 horas', 'viv'), it('PP-5', 'Sin cifra', 'san')];
  const vox = [it('VOX-1', 'IVA del 0 %', 'fis'), it('VOX-2', 'En 24 horas', 'viv')];
  test('alterna partidos, plazos cortos primero y una por tema', () => {
    expect(featured([{ party: 'PP', items: pp }, { party: 'VOX', items: vox }]).map((f) => f.item.public_code)).toEqual(['PP-4', 'VOX-2', 'PP-3', 'VOX-1', 'PP-1']);
  });
  test('una promesa compartida sale una sola vez', () => {
    const both = it('PPVOX-1', 'En 10 días', 'ene');
    expect(featured([{ party: 'PP', items: [both] }, { party: 'VOX', items: [both] }])).toHaveLength(1);
  });
});
