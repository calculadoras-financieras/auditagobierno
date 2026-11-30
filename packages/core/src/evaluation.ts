// Motor de evaluación determinista para compromisos cuantitativos (metodología §4.1).
// Sin IA: fórmulas fijas, públicas y probadas. Ante cualquier duda devuelve null con el motivo,
// nunca un 0 % ni un valor inventado.

export interface ProgressInput {
  baseline: number | null | undefined; // valor inicial
  target: number | null | undefined; // objetivo comprometido
  current: number | null | undefined; // valor actual oficial
}

export type Result<T> = { ok: true; value: T } | { ok: false; reason: string };

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/**
 * Progreso hacia el objetivo, en %: (actual − inicial) / (objetivo − inicial) × 100.
 * Vale para objetivos de subida y de bajada. Puede ser negativo (se ha alejado del objetivo)
 * o superior a 100 (lo ha superado): se devuelve tal cual, sin recortar.
 */
export function progressPct({ baseline, target, current }: ProgressInput): Result<number> {
  if (!isNum(baseline)) return { ok: false, reason: 'Falta el valor inicial' };
  if (!isNum(target)) return { ok: false, reason: 'Falta el objetivo' };
  if (!isNum(current)) return { ok: false, reason: 'Falta el valor actual' };
  if (target === baseline) return { ok: false, reason: 'El objetivo coincide con el valor inicial: no se puede medir un avance' };
  return { ok: true, value: ((current - baseline) / (target - baseline)) * 100 };
}

const DAY = 86_400_000;
function parseDate(iso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const t = Date.parse(`${iso}T00:00:00Z`);
  return Number.isNaN(t) ? null : t;
}

export interface LinearReferenceInput {
  baseline: number | null | undefined;
  target: number | null | undefined;
  startDate: string; // fecha del valor inicial (AAAA-MM-DD)
  deadline: string; // plazo del compromiso (AAAA-MM-DD)
  atDate: string; // fecha de referencia del valor actual (AAAA-MM-DD)
}

/**
 * Referencia lineal: el valor que habría que observar en `atDate` si el avance fuera constante
 * desde el inicio hasta el plazo. Es solo una vara de medir: NO es una predicción.
 */
export function linearReference({ baseline, target, startDate, deadline, atDate }: LinearReferenceInput): Result<number> {
  if (!isNum(baseline) || !isNum(target)) return { ok: false, reason: 'Faltan el valor inicial o el objetivo' };
  const s = parseDate(startDate);
  const d = parseDate(deadline);
  const a = parseDate(atDate);
  if (s === null || d === null || a === null) return { ok: false, reason: 'Fecha no válida' };
  if (d <= s) return { ok: false, reason: 'El plazo debe ser posterior a la fecha inicial' };
  if (a < s) return { ok: false, reason: 'La fecha del dato es anterior a la fecha inicial' };
  const fraction = Math.min(1, (a - s) / (d - s));
  return { ok: true, value: baseline + (target - baseline) * fraction };
}

/** Fracción del plazo transcurrida (0–1). */
export function elapsedFraction(startDate: string, deadline: string, atDate: string): Result<number> {
  const s = parseDate(startDate);
  const d = parseDate(deadline);
  const a = parseDate(atDate);
  if (s === null || d === null || a === null) return { ok: false, reason: 'Fecha no válida' };
  if (d <= s) return { ok: false, reason: 'El plazo debe ser posterior a la fecha inicial' };
  return { ok: true, value: Math.max(0, Math.min(1, (a - s) / (d - s))) };
}

export const daysBetween = (fromIso: string, toIso: string): number | null => {
  const f = parseDate(fromIso);
  const t = parseDate(toIso);
  return f === null || t === null ? null : Math.round((t - f) / DAY);
};

/** Aviso obligatorio junto a cualquier referencia lineal. */
export const LINEAR_REFERENCE_NOTICE = 'Referencia lineal: valor esperado si el avance fuera constante. No es una predicción.';
