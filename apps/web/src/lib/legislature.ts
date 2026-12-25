// Reloj de la legislatura, plazos de los compromisos y ritmo hacia una meta numérica.
// Todo el cálculo es determinista (fechas del calendario, sumas y proporciones), nunca con IA.
// Reglas (docs/04-metodologia.md §4.1 y §6.1):
//  · El mandato del Gobierno se cuenta desde su toma de posesión (decisión M-031 del propietario); el propietario anota
//    esa fecha en el panel cuando se publique en el BOE. La legislatura termina cuatro años después de las elecciones
//    (art. 68.4 de la Constitución), salvo disolución anticipada.
//  · Los plazos de los compromisos cuentan desde el día de la toma de posesión.
//  · Ritmo: se suma el indicador desde el día de la toma de posesión; el mes en que se toma posesión cuenta en proporción
//    a los días que quedan de ese mes. La referencia lineal es la parte de la meta que correspondería al último mes
//    publicado si el avance fuese constante. No es una predicción.

import { addDays, addYears, daysBetween, isExpired, plazoDue, type Plazo } from '@ag/core/deadlines';
import { partyName } from './simple-status.ts';
import { formatPeriod } from './format.ts';

export { addDays, addMonths, addYears, daysBetween, todayMadrid, type Plazo } from '@ag/core/deadlines';

export type EventKind = 'convocatoria' | 'elecciones' | 'constitucion_cortes' | 'investidura' | 'toma_posesion' | 'disolucion';
export interface LegislatureEvent {
  id: string;
  legislature_id: string;
  kind: EventKind;
  event_date: string; // AAAA-MM-DD
  status: 'previsto' | 'ocurrido';
  description: string;
  source_title: string;
  source_url: string;
  source_ref: string | null;
}

export const EVENT_LABEL: Record<EventKind, string> = {
  convocatoria: 'Convocatoria de elecciones',
  elecciones: 'Elecciones generales',
  constitucion_cortes: 'Constitución de las Cortes',
  investidura: 'Investidura',
  toma_posesion: 'Toma de posesión del Gobierno',
  disolucion: 'Disolución de las Cortes',
};

export interface Clock {
  legislatureId: string;
  election: LegislatureEvent | null;
  /** Fin natural de la legislatura: cuatro años después de las elecciones (art. 68.4 CE), salvo disolución anticipada. */
  naturalEnd: string | null;
  dissolution: LegislatureEvent | null;
  /** Día de Gobierno (el día de la toma de posesión es el día 1); null hasta la toma de posesión. */
  dayOfGovernment: number | null;
  /** Días que quedan hasta el final de la legislatura; solo con Gobierno formado. */
  daysToEnd: number | null;
  /** Toma de posesión YA ocurrida y publicada; null si el Gobierno no se ha formado. */
  inauguration: string | null;
  inaugurationEvent: LegislatureEvent | null;
  /** Próximos hitos con fecha oficial fijada (hoy o después). */
  upcoming: LegislatureEvent[];
  /** Hitos ya ocurridos o con fecha pasada, en orden. */
  past: LegislatureEvent[];
}

export function legislatureClock(events: LegislatureEvent[], today: string): Clock | null {
  if (events.length === 0) return null;
  const by = (k: EventKind) => events.find((e) => e.kind === k) ?? null;
  const election = by('elecciones');
  const dissolution = events.find((e) => e.kind === 'disolucion' && e.status === 'ocurrido') ?? null;
  const naturalEnd = election ? addYears(election.event_date, 4) : null;
  const end = dissolution?.event_date ?? naturalEnd;
  const ins = by('toma_posesion');
  const inauguration = ins && ins.status === 'ocurrido' && ins.event_date <= today ? ins.event_date : null;
  const sorted = [...events].sort((a, b) => a.event_date.localeCompare(b.event_date));
  return {
    legislatureId: events[0]!.legislature_id,
    election,
    naturalEnd,
    dissolution,
    dayOfGovernment: inauguration ? daysBetween(inauguration, today) + 1 : null,
    daysToEnd: inauguration && end && end >= today ? daysBetween(today, end) : null,
    inauguration,
    inaugurationEvent: ins,
    upcoming: sorted.filter((e) => e.event_date >= today && e.kind !== 'convocatoria'),
    past: sorted.filter((e) => e.event_date < today),
  };
}

/** Cuánto ha pasado del tiempo de este Gobierno: de la toma de posesión al final de la legislatura. */
export interface Term { day: number; total: number; pct: number }
export function termProgress(clock: Clock | null): Term | null {
  if (!clock || clock.dayOfGovernment === null || clock.daysToEnd === null) return null;
  const total = clock.dayOfGovernment + clock.daysToEnd;
  return { day: clock.dayOfGovernment, total, pct: (clock.dayOfGovernment / total) * 100 };
}

// ── Plazos ──
export interface DeadlineState {
  que: string;
  /** «Solo PP» o «Solo Vox» si el plazo lo dio solo uno de los partidos de una promesa compartida. */
  only: string | null;
  /** Texto del plazo tal como se aplica ("100 días desde la toma de posesión"). */
  rule: string;
  /** Fecha de vencimiento; null mientras no haya toma de posesión (si el plazo cuenta desde ella). */
  due: string | null;
  daysLeft: number | null;
  expired: boolean;
}

export function plazoRule(p: Plazo): string {
  if ('fecha' in p) return `hasta el ${formatPeriod(p.fecha)}`;
  if ('dias' in p) return `${p.dias} días desde la toma de posesión`;
  return `${p.meses} ${p.meses === 1 ? 'mes' : 'meses'} desde la toma de posesión`;
}

export function deadlineState(p: Plazo, inauguration: string | null, today: string): DeadlineState {
  const due = plazoDue(p, inauguration);
  return {
    que: p.que,
    only: p.partido ? `Solo ${partyName(p.partido.toUpperCase())}` : null,
    rule: plazoRule(p),
    due,
    daysLeft: due && due >= today ? daysBetween(today, due) : null,
    expired: isExpired(due, today),
  };
}

/** Frase del plazo para la imagen de compartir; null si aún no hay fecha de vencimiento. */
export function deadlineNote(d: DeadlineState): string | null {
  if (!d.due) return null;
  const text = d.expired ? `el plazo venció el ${formatPeriod(d.due)}.` : `plazo: ${formatPeriod(d.due)} (quedan ${d.daysLeft} días).`;
  return d.only ? `${d.only}, ${text}` : text.charAt(0).toUpperCase() + text.slice(1);
}

// ── Ritmo hacia una meta numérica ──
export interface Objetivo { valor: number; unidad: string; indicador: string; calculo: 'suma_desde_toma' }
export interface MonthlyPoint { period: string; period_start: string; period_end: string; value: number; provisional: boolean }

export interface PaceState {
  target: number;
  unit: string;
  /** Hasta cuándo: fin de la legislatura (fin natural si no hay disolución). */
  end: string | null;
  started: boolean;
  /** Suma del indicador desde el día de la toma de posesión. */
  cumulative: number | null;
  countedFrom: string | null;
  lastPeriod: string | null;
  lastProvisional: boolean;
  /** Mes de la toma de posesión contado en proporción a sus días (si la toma no fue el día 1). */
  prorated: { period: string; days: number; monthDays: number } | null;
  /** Referencia lineal en el último mes publicado (no es una predicción). */
  linearAtLast: number | null;
  /** Ritmo mensual medio necesario para llegar a la meta desde la toma de posesión hasta el final de la legislatura. */
  requiredPerMonth: number | null;
  /** Contexto previo (solo contexto): los últimos 12 meses completos publicados antes de la toma de posesión. */
  context: { from: string; to: string; sum: number; perMonth: number } | null;
}

const monthsBetween = (a: string, b: string) => daysBetween(a, b) / (365.25 / 12);
const len = (p: MonthlyPoint) => daysBetween(p.period_start, p.period_end) + 1;

export function paceState(obj: Objetivo, points: MonthlyPoint[], inauguration: string | null, end: string | null): PaceState {
  const sorted = [...points].sort((a, b) => a.period_start.localeCompare(b.period_start));
  const before = inauguration ? sorted.filter((p) => p.period_end < inauguration) : sorted;
  const last12 = before.slice(-12);
  const sum12 = last12.reduce((s, p) => s + p.value, 0);
  const context = last12.length === 12 ? { from: last12[0]!.period, to: last12[11]!.period, sum: sum12, perMonth: sum12 / 12 } : null;
  const base: PaceState = {
    target: obj.valor, unit: obj.unidad, end, started: !!inauguration, cumulative: null, countedFrom: null, lastPeriod: null,
    lastProvisional: false, prorated: null, linearAtLast: null, requiredPerMonth: null, context,
  };
  if (!inauguration || !end) return base;
  const endExcl = addDays(end, 1);
  const required = obj.valor / monthsBetween(inauguration, endExcl);
  const counted = sorted.filter((p) => p.period_end >= inauguration && p.period_start <= end);
  if (counted.length === 0) return { ...base, countedFrom: inauguration, requiredPerMonth: required };
  let prorated: PaceState['prorated'] = null;
  let cumulative = 0;
  for (const p of counted) {
    const from = p.period_start < inauguration ? inauguration : p.period_start;
    const to = p.period_end > end ? end : p.period_end;
    const days = daysBetween(from, to) + 1;
    if (days < len(p) && p.period_start < inauguration) prorated = { period: p.period, days, monthDays: len(p) };
    cumulative += p.value * (days / len(p));
  }
  const last = counted[counted.length - 1]!;
  const lastDay = addDays(last.period_end > end ? end : last.period_end, 1);
  return {
    ...base,
    cumulative,
    countedFrom: inauguration,
    lastPeriod: last.period,
    lastProvisional: counted.some((p) => p.provisional),
    prorated,
    linearAtLast: obj.valor * Math.min(1, daysBetween(inauguration, lastDay) / daysBetween(inauguration, endExcl)),
    requiredPerMonth: required,
  };
}

// ── Consulta ──
export async function loadLegislatureEvents(db: D1Database): Promise<LegislatureEvent[]> {
  const { results } = await db
    .prepare(
      `SELECT e.* FROM v_public_legislature_events e
        WHERE e.legislature_id = (SELECT value FROM settings WHERE key = 'legislatura_referencia')
        ORDER BY e.event_date`,
    )
    .all<LegislatureEvent>();
  return results;
}
