// Presentación de los estados de cumplimiento: orden, icono propio y color (variable CSS --st-<estado>).
// El color nunca va solo: siempre se acompaña de icono y texto.
import { EVALUATION_STATUS_INFO, type EvaluationStatus } from '@ag/core';

/** Orden de presentación: de más a menos avanzado; los no evaluables al final. */
export const STATUS_ORDER: EvaluationStatus[] = [
  'cumplido', 'parcialmente_cumplido', 'en_ejecucion', 'sin_avances_acreditados', 'incumplido',
  'suspendido_retirado', 'modificado', 'no_evaluable',
];

// Iconos de 24 × 24 dibujados para el proyecto (círculo + signo).
const C = '<circle cx="12" cy="12" r="9"/>';
const ICONS: Record<EvaluationStatus, string> = {
  cumplido: `${C}<path d="m8 12.5 2.8 2.8L16.5 9.5"/>`,
  parcialmente_cumplido: `${C}<path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" stroke="none"/>`,
  en_ejecucion: `${C}<path d="M10 8.5v7l6-3.5Z" fill="currentColor" stroke="none"/>`,
  sin_avances_acreditados: `${C}<path d="M9 7.5h6L9 16.5h6Z"/>`, // reloj de arena: falta tiempo, no está parada
  incumplido: `${C}<path d="m9 9 6 6M15 9l-6 6"/>`,
  suspendido_retirado: `${C}<path d="m5.7 5.7 12.6 12.6"/>`,
  modificado: `<path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17Z"/><path d="m14 8 3 3"/>`,
  no_evaluable: `${C}<path d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6"/><path d="M12 17h.01"/>`,
};

export function statusIcon(status: string): string {
  return ICONS[status as EvaluationStatus] ?? ICONS.no_evaluable;
}

export function statusLabel(status: string): string {
  return EVALUATION_STATUS_INFO[status as EvaluationStatus]?.label ?? status;
}

export function statusColor(status: string): string {
  return `var(--st-${STATUS_ORDER.includes(status as EvaluationStatus) ? status : 'no_evaluable'})`;
}

/** Cuenta por estado, en el orden de presentación, solo con los estados presentes. */
export function countByStatus(items: { evaluation_status: string }[]): { status: string; n: number }[] {
  const m = new Map<string, number>();
  for (const i of items) m.set(i.evaluation_status, (m.get(i.evaluation_status) ?? 0) + 1);
  return STATUS_ORDER.filter((s) => m.has(s)).map((s) => ({ status: s, n: m.get(s)! }));
}
