// Reloj de la legislatura, plazos y ritmo. Datos FICTICIOS (fechas y cifras inventadas solo para la prueba).
import { describe, expect, test } from 'vitest';
import { addMonths, addYears, deadlineState, legislatureClock, paceState, type LegislatureEvent, type MonthlyPoint } from '../src/lib/legislature.ts';

const ev = (kind: LegislatureEvent['kind'], event_date: string, status: LegislatureEvent['status'] = 'previsto'): LegislatureEvent => ({
  id: kind, legislature_id: 'L', kind, event_date, status, description: 'x', source_title: 'x', source_url: 'https://example.invalid', source_ref: null,
});

describe('fechas', () => {
  test('meses y años de calendario, con fin de mes', () => {
    expect(addMonths('2031-01-31', 1)).toBe('2031-02-28');
    expect(addMonths('2032-01-31', 1)).toBe('2032-02-29');
    expect(addMonths('2031-11-15', 18)).toBe('2033-05-15');
    expect(addYears('2032-02-29', 4)).toBe('2036-02-29');
    expect(addYears('2031-03-10', 4)).toBe('2035-03-10');
  });
});

describe('reloj', () => {
  const events = [ev('convocatoria', '2031-01-20', 'ocurrido'), ev('elecciones', '2031-03-10'), ev('constitucion_cortes', '2031-04-02')];
  test('días desde las elecciones y hasta el fin natural (cuatro años)', () => {
    const c = legislatureClock(events, '2031-03-13')!;
    expect(c.naturalEnd).toBe('2035-03-10');
    expect(c.daysSinceElection).toBe(3);
    expect(c.totalDays).toBe(1461);
    expect(c.daysToEnd).toBe(1458);
    expect(c.inauguration).toBeNull();
    expect(c.upcoming.map((e) => e.kind)).toEqual(['constitucion_cortes']);
  });
  test('una toma de posesión solo prevista no arranca los plazos', () => {
    expect(legislatureClock([...events, ev('toma_posesion', '2031-05-01')], '2031-06-01')!.inauguration).toBeNull();
    expect(legislatureClock([...events, ev('toma_posesion', '2031-05-01', 'ocurrido')], '2031-06-01')!.inauguration).toBe('2031-05-01');
  });
  test('la disolución anticipada adelanta el fin', () => {
    const c = legislatureClock([...events, ev('disolucion', '2033-06-01', 'ocurrido')], '2033-05-01')!;
    expect(c.daysToEnd).toBe(31);
  });
  test('sin hitos no hay reloj', () => expect(legislatureClock([], '2031-01-01')).toBeNull());
});

describe('plazos', () => {
  test('desde la toma de posesión: sin fecha hasta que ocurre', () => {
    const p = { que: 'Aprobar X', desde: 'toma_de_posesion' as const, dias: 100 };
    expect(deadlineState(p, null, '2031-04-01')).toMatchObject({ due: null, expired: false, rule: '100 días desde la toma de posesión' });
    expect(deadlineState(p, '2031-05-01', '2031-05-11')).toMatchObject({ due: '2031-08-09', daysLeft: 90, expired: false });
    expect(deadlineState(p, '2031-05-01', '2031-08-10')).toMatchObject({ expired: true, daysLeft: null });
    expect(deadlineState({ que: 'Y', desde: 'toma_de_posesion', meses: 6 }, '2031-05-01', '2031-05-01').due).toBe('2031-11-01');
  });
  test('fecha fija', () => expect(deadlineState({ que: 'Z', fecha: '2032-12-31' }, null, '2032-12-01')).toMatchObject({ due: '2032-12-31', daysLeft: 30 }));
});

describe('ritmo', () => {
  const obj = { valor: 1200, unidad: 'casas', indicador: 'i', calculo: 'suma_desde_toma' as const };
  const months = (from: number, n: number, v: number): MonthlyPoint[] => Array.from({ length: n }, (_, i) => {
    const y = 2031 + Math.floor((from - 1 + i) / 12);
    const m = ((from - 1 + i) % 12) + 1;
    const mm = String(m).padStart(2, '0');
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return { period: `${y}-${mm}`, period_start: `${y}-${mm}-01`, period_end: `${y}-${mm}-${last}`, value: v, provisional: false };
  });
  test('antes de la toma de posesión: solo contexto de los 12 meses previos', () => {
    const s = paceState(obj, months(1, 14, 10), null, '2035-03-10');
    expect(s.started).toBe(false);
    expect(s.cumulative).toBeNull();
    expect(s.context).toMatchObject({ from: '2031-03', to: '2032-02', sum: 120, perMonth: 10 });
  });
  test('suma solo los meses que empiezan el día de la toma o después; referencia lineal proporcional al tiempo', () => {
    // Toma de posesión el 15-05-2031: mayo no cuenta (empieza antes); se cuentan junio, julio y agosto.
    const s = paceState(obj, months(1, 8, 10), '2031-05-15', '2035-05-31');
    expect(s.countedFrom).toBe('2031-06-01');
    expect(s.cumulative).toBe(30);
    expect(s.lastPeriod).toBe('2031-08');
    // De 01-06-2031 a 01-06-2035 hay 48 meses; tras 3 meses la referencia es 3/48 de 1.200 (aprox. 75).
    expect(s.linearAtLast).toBeGreaterThan(74);
    expect(s.linearAtLast).toBeLessThan(76);
    expect(s.requiredPerMonth).toBeCloseTo(25, 0);
    expect(s.context).toBeNull(); // menos de 12 meses previos: no se muestra contexto incompleto
  });
});
