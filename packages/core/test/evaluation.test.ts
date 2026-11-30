import { describe, expect, test } from 'vitest';
import { daysBetween, elapsedFraction, linearReference, progressPct } from '../src/index.ts';

describe('Progreso hacia el objetivo', () => {
  test('objetivo de subida (p. ej. construir viviendas)', () => {
    expect(progressPct({ baseline: 0, target: 100_000, current: 25_000 })).toEqual({ ok: true, value: 25 });
  });
  test('objetivo de bajada (p. ej. reducir el paro del 12 % al 8 %)', () => {
    expect(progressPct({ baseline: 12, target: 8, current: 10 })).toEqual({ ok: true, value: 50 });
  });
  test('alejarse del objetivo da progreso negativo; superarlo, más de 100 (sin recortes)', () => {
    expect(progressPct({ baseline: 12, target: 8, current: 13 })).toEqual({ ok: true, value: -25 });
    expect(progressPct({ baseline: 0, target: 10, current: 12 })).toEqual({ ok: true, value: 120 });
  });
  test('sin datos completos NO hay porcentaje (nunca 0 % por falta de datos)', () => {
    expect(progressPct({ baseline: 1, target: 2, current: null })).toEqual({ ok: false, reason: 'Falta el valor actual' });
    expect(progressPct({ baseline: undefined, target: 2, current: 1 }).ok).toBe(false);
    expect(progressPct({ baseline: 1, target: 2, current: Number.NaN }).ok).toBe(false);
  });
  test('objetivo igual al valor inicial: no medible', () => {
    expect(progressPct({ baseline: 5, target: 5, current: 6 }).ok).toBe(false);
  });
});

describe('Referencia lineal (no es una predicción)', () => {
  const base = { baseline: 0, target: 100, startDate: '2027-01-01', deadline: '2031-01-01' };
  test('a mitad de plazo, la referencia es la mitad del camino', () => {
    const r = linearReference({ ...base, atDate: '2029-01-01' });
    expect(r.ok && Math.round(r.value)).toBe(50);
  });
  test('pasado el plazo, la referencia es el objetivo', () => {
    expect(linearReference({ ...base, atDate: '2032-06-01' })).toEqual({ ok: true, value: 100 });
  });
  test('fechas imposibles o anteriores al inicio', () => {
    expect(linearReference({ ...base, atDate: '2026-12-31' }).ok).toBe(false);
    expect(linearReference({ ...base, deadline: '2026-01-01', atDate: '2027-06-01' }).ok).toBe(false);
    expect(linearReference({ ...base, atDate: '2027-13-01' }).ok).toBe(false);
  });
  test('fracción de plazo transcurrida y días', () => {
    expect(elapsedFraction('2027-01-01', '2027-01-11', '2027-01-06')).toEqual({ ok: true, value: 0.5 });
    expect(daysBetween('2026-11-30', '2026-12-31')).toBe(31);
  });
});
