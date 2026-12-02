// Registro de actualización de los datos (petición del propietario, 02-12-2026): cada indicador tiene su propio control
// (ritmo de comprobación según el calendario de su organismo y antigüedad máxima del último dato). Aquí se calcula,
// de forma determinista, la próxima comprobación y los avisos: dato atrasado, error en la última consulta o
// comprobación automática que no se está ejecutando.

export type CheckEvery = 'diaria' | 'semanal' | 'quincenal' | 'mensual';
/** Horas entre comprobaciones (las mismas que usa la tarea automática: packages/indicators/src/ingest.ts). */
export const CHECK_HOURS: Record<CheckEvery, number> = { diaria: 20, semanal: 156, quincenal: 332, mensual: 692 };
export const CHECK_LABEL: Record<CheckEvery, string> = { diaria: 'Cada día', semanal: 'Cada semana', quincenal: 'Cada 15 días', mensual: 'Cada mes' };
/** Si la tarea automática no ha consultado nada en este tiempo, se avisa de que no se está ejecutando. */
export const SCHEDULER_ALERT_HOURS = 36;

export interface RefreshRow {
  id: string;
  name: string;
  organism: string;
  periodicity: string;
  approved: number;
  published: number;
  check_every: CheckEvery | null;
  calendar: string | null;
  max_age_days: number | null;
  owner_task: string | null;
  last_ok_at: string | null;
  last_status: string | null;
  last_error: string | null;
  last_run_at: string | null;
  latest_period: string | null;
  latest_period_end: string | null;
  latest_captured_at: string | null;
}

export type RefreshState = 'al_dia' | 'retraso' | 'error' | 'sin_datos' | 'sin_control' | 'sin_aprobar';
export const STATE_LABEL: Record<RefreshState, string> = {
  al_dia: 'Al día', retraso: 'Posible retraso', error: 'Error en la última consulta', sin_datos: 'Sin datos todavía',
  sin_control: 'Sin control configurado', sin_aprobar: 'Ficha sin aprobar (no se actualiza)',
};

export interface RefreshAssessment extends RefreshRow {
  state: RefreshState;
  /** Días desde el final del último periodo publicado hasta hoy. */
  ageDays: number | null;
  nextCheckAt: string | null;
}

const DAY = 86_400_000;

export function assessRefresh(r: RefreshRow, now: Date): RefreshAssessment {
  // Días de calendario entre el final del último periodo y hoy (UTC).
  const today = now.toISOString().slice(0, 10);
  const ageDays = r.latest_period_end ? Math.round((Date.parse(today) - Date.parse(r.latest_period_end)) / DAY) : null;
  const nextCheckAt = r.check_every
    ? (r.last_ok_at ? new Date(Date.parse(r.last_ok_at) + CHECK_HOURS[r.check_every] * 3_600_000).toISOString() : now.toISOString())
    : null;
  let state: RefreshState;
  if (!r.approved) state = 'sin_aprobar';
  else if (!r.check_every || r.max_age_days === null) state = 'sin_control';
  else if (r.last_status === 'error') state = 'error';
  else if (ageDays === null) state = 'sin_datos';
  else if (ageDays > r.max_age_days) state = 'retraso';
  else state = 'al_dia';
  return { ...r, state, ageDays, nextCheckAt };
}

const ORDER: RefreshState[] = ['error', 'retraso', 'sin_datos', 'sin_control', 'al_dia', 'sin_aprobar'];
export function sortAssessments(a: RefreshAssessment[]): RefreshAssessment[] {
  return [...a].sort((x, y) => ORDER.indexOf(x.state) - ORDER.indexOf(y.state) || x.name.localeCompare(y.name, 'es'));
}

/** Salud de la tarea automática: cuándo consultó algo por última vez. */
export function schedulerHealth(lastRunAt: string | null, now: Date): { ok: boolean; hoursSince: number | null } {
  if (!lastRunAt) return { ok: false, hoursSince: null };
  const h = (now.getTime() - Date.parse(lastRunAt)) / 3_600_000;
  return { ok: h <= SCHEDULER_ALERT_HOURS, hoursSince: Math.floor(h) };
}

export async function loadRefreshStatus(db: D1Database): Promise<RefreshRow[]> {
  const { results } = await db.prepare('SELECT * FROM v_data_refresh_status').all<RefreshRow>();
  return results;
}

/** Última ejecución terminada de cualquier consulta de indicadores (la hace la tarea automática diaria o una manual). */
export async function lastIndicatorRun(db: D1Database): Promise<string | null> {
  const r = await db.prepare(`SELECT MAX(finished_at) AS t FROM fetch_runs WHERE job LIKE 'indicator:%' AND finished_at IS NOT NULL`).first<{ t: string | null }>();
  return r?.t ?? null;
}
