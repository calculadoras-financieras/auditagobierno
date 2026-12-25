// Fechas de calendario y vencimiento de los plazos de las promesas (determinista). Lo usan la web, el panel y el parte diario.

const DAY = 86_400_000;
const utc = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
/** Días naturales de a a b (b − a). */
export const daysBetween = (a: string, b: string) => Math.round((utc(b) - utc(a)) / DAY);
export const addDays = (d: string, n: number) => iso(utc(d) + n * DAY);
/** Suma meses de calendario; si el día no existe en el mes de llegada, se usa el último día de ese mes. */
export function addMonths(d: string, n: number): string {
  const y = Number(d.slice(0, 4));
  const m = Number(d.slice(5, 7)) - 1 + n;
  const day = Number(d.slice(8, 10));
  const ty = y + Math.floor(m / 12);
  const tm = ((m % 12) + 12) % 12;
  const last = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  return iso(Date.UTC(ty, tm, Math.min(day, last)));
}
export const addYears = (d: string, n: number) => addMonths(d, 12 * n);

/** Fecha de hoy en Madrid (AAAA-MM-DD). */
export function todayMadrid(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** `partido`: en una promesa compartida, el único partido que dio ese plazo (nunca se atribuye al otro). */
export type Plazo = { partido?: 'pp' | 'vox' } & (
  | { que: string; desde: 'toma_de_posesion'; dias: number }
  | { que: string; desde: 'toma_de_posesion'; meses: number }
  | { que: string; fecha: string });

/** Fecha en que vence un plazo; null si cuenta desde la toma de posesión y aún no la hay. */
export function plazoDue(p: Plazo, inauguration: string | null): string | null {
  if ('fecha' in p) return p.fecha;
  if (!inauguration) return null;
  return 'dias' in p ? addDays(inauguration, p.dias) : addMonths(inauguration, p.meses);
}

/** El último día del plazo todavía cuenta: vence al día siguiente. */
export const isExpired = (due: string | null, today: string) => !!due && due < today;
