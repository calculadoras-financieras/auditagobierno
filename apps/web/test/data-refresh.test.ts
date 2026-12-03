// Registro de actualización y tareas del propietario. Datos FICTICIOS.
import { describe, expect, test } from 'vitest';
import { assessRefresh, schedulerHealth, sortAssessments, type RefreshRow } from '../src/lib/data-refresh.ts';
import { needsAttention, OWNER_TASKS, planTasks, type OwnerTask, type TaskContext } from '../src/lib/owner-tasks.ts';

const now = new Date('2031-03-10T12:00:00Z');
const row = (o: Partial<RefreshRow>): RefreshRow => ({
  id: 'x', name: 'X', organism: 'O', periodicity: 'mensual', approved: 1, published: 1, check_every: 'diaria', calendar: 'c',
  max_age_days: 45, owner_task: null, last_ok_at: '2031-03-10T10:00:00Z', last_status: 'ok', last_error: null,
  last_run_at: '2031-03-10T10:00:00Z', latest_period: '2031-01', latest_period_end: '2031-01-31', latest_captured_at: '2031-02-28T10:00:00Z', ...o,
});

describe('registro de actualización', () => {
  test('al día, retraso, error, sin aprobar y sin datos', () => {
    expect(assessRefresh(row({}), now).state).toBe('al_dia'); // 38 días ≤ 45
    expect(assessRefresh(row({}), now).ageDays).toBe(38);
    expect(assessRefresh(row({ max_age_days: 30 }), now).state).toBe('retraso');
    expect(assessRefresh(row({ last_status: 'error' }), now).state).toBe('error');
    expect(assessRefresh(row({ approved: 0 }), now).state).toBe('sin_aprobar');
    expect(assessRefresh(row({ latest_period_end: null, latest_period: null }), now).state).toBe('sin_datos');
    expect(assessRefresh(row({ check_every: null }), now).state).toBe('sin_control');
  });
  test('próxima comprobación según el ritmo propio', () => {
    expect(assessRefresh(row({ check_every: 'semanal' }), now).nextCheckAt).toBe('2031-03-16T22:00:00.000Z'); // +156 h
    expect(assessRefresh(row({ last_ok_at: null }), now).nextCheckAt).toBe(now.toISOString());
  });
  test('los problemas salen primero', () => {
    const s = sortAssessments([assessRefresh(row({ id: 'a', name: 'A' }), now), assessRefresh(row({ id: 'b', name: 'B', last_status: 'error' }), now)]);
    expect(s.map((r) => r.id)).toEqual(['b', 'a']);
  });
  test('aviso si la tarea automática no se ejecuta', () => {
    expect(schedulerHealth('2031-03-09T12:00:00Z', now)).toEqual({ ok: true, hoursSince: 24 });
    expect(schedulerHealth('2031-03-08T12:00:00Z', now).ok).toBe(false);
    expect(schedulerHealth(null, now).ok).toBe(false);
  });
});

describe('tareas del propietario', () => {
  const ctx: TaskContext = { pendingReview: 3, pendingAlerts: 0, doubtfulCandidates: 0, hasInauguration: false, dataProblems: 0, waitingListLatest: null, expiredDeadlines: [], pendingEvaluations: 0 };
  const T: OwnerTask[] = [
    { id: 'quincenal', title: 'Q', everyDays: 15, why: 'w', steps: () => ['s'] },
    { id: 'si-hay', title: 'S', everyDays: 7, why: 'w', steps: () => ['s'], active: (c) => c.pendingReview > 0, count: (c) => c.pendingReview },
    { id: 'solo-si-alertas', title: 'A', everyDays: 7, why: 'w', steps: () => ['s'], active: (c) => c.pendingAlerts > 0 },
    { id: 'unica', title: 'U', everyDays: null, why: 'w', steps: () => ['s'], active: (c) => !c.hasInauguration },
  ];
  test('nunca hecha toca hoy; hecha hace 20 días con ritmo de 15 está atrasada; las inactivas no salen', () => {
    const v = planTasks(ctx, new Map([['quincenal', '2031-02-18T09:00:00Z'], ['si-hay', '2031-03-08T09:00:00Z']]), now, T);
    expect(v.map((x) => [x.task.id, x.status, x.due])).toEqual([
      ['quincenal', 'atrasada', '2031-03-05'], ['unica', 'cuando_ocurra', null], ['si-hay', 'proxima', '2031-03-15'],
    ]);
    expect(v.find((x) => x.task.id === 'si-hay')!.count).toBe(3);
    expect(needsAttention(v)).toBe(2);
  });
  test('la tarea única desaparece cuando ocurre lo esperado', () => {
    expect(planTasks({ ...ctx, hasInauguration: true }, new Map(), now, T).some((x) => x.task.id === 'unica')).toBe(false);
  });
  test('la tarea de plazos vencidos solo aparece si hay alguno y los nombra', () => {
    const t = OWNER_TASKS.find((x) => x.id === 'plazos-vencidos')!;
    expect(t.active!(ctx)).toBe(false);
    const c2 = { ...ctx, expiredDeadlines: ['PP-ENE-0005', 'PP-ADM-0016'] };
    expect(t.active!(c2)).toBe(true);
    expect(t.steps(c2)[0]).toContain('PP-ENE-0005, PP-ADM-0016');
  });
  test('una tarea única cerrable desaparece al marcarla como hecha', () => {
    const once: OwnerTask[] = [{ id: 'una-vez', title: 'U', everyDays: null, doneOnce: true, why: 'w', steps: () => ['s'] }];
    expect(planTasks(ctx, new Map(), now, once).map((v) => v.status)).toEqual(['cuando_ocurra']);
    expect(planTasks(ctx, new Map([['una-vez', '2031-03-01T00:00:00Z']]), now, once)).toEqual([]);
  });
  test('una tarea con requisitos solo aparece cuando esos requisitos constan como hechos', () => {
    const chain: OwnerTask[] = [
      { id: 'dominio', title: 'D', everyDays: null, doneOnce: true, why: 'w', steps: () => ['s'] },
      { id: 'proteger', title: 'P', everyDays: null, doneOnce: true, after: ['dominio'], why: 'w', steps: () => ['s'] },
    ];
    expect(planTasks(ctx, new Map(), now, chain).map((v) => v.task.id)).toEqual(['dominio']);
    expect(planTasks(ctx, new Map([['dominio', '2031-03-01T00:00:00Z']]), now, chain).map((v) => v.task.id)).toEqual(['proteger']);
  });
  test('todas las tareas reales tienen instrucciones y sus requisitos existen', () => {
    const ids = new Set(OWNER_TASKS.map((t) => t.id));
    expect(ids.size).toBe(OWNER_TASKS.length);
    for (const t of OWNER_TASKS) {
      expect(t.steps(ctx).length, t.id).toBeGreaterThanOrEqual(2);
      expect(t.why.length, t.id).toBeGreaterThan(20);
      for (const a of t.after ?? []) expect(ids.has(a), `${t.id} → ${a}`).toBe(true);
    }
  });
});

describe('tarea del barómetro del CIS', () => {
  test('busca el mes siguiente al último aprobado desde el día 10', async () => {
    const { barometerMonth, nextBarometer } = await import('../src/lib/owner-tasks.ts');
    expect(barometerMonth('Barómetro de noviembre 2026')).toBe('2026-11');
    expect(barometerMonth(null)).toBeNull();
    expect(nextBarometer('2026-11')).toEqual({ month: 'diciembre de 2026', from: '2026-12-10' });
    expect(nextBarometer('2026-12')).toEqual({ month: 'enero de 2027', from: '2027-01-10' });
    expect(nextBarometer(null)).toBeNull();
  });
});
