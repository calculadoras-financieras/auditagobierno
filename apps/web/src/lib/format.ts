// Formatos de presentación en español.

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** '2026-11' → 'noviembre 2026'; '2026-Q3' → '3.er trimestre 2026'; '2026-S1' → '1.er semestre 2026'. */
export function formatPeriod(period: string): string {
  let m: RegExpExecArray | null;
  if ((m = /^(\d{4})-(\d{2})$/.exec(period))) return `${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
  if ((m = /^(\d{4})-Q([1-4])$/.exec(period))) return `${['1.er', '2.º', '3.er', '4.º'][Number(m[2]) - 1]} trimestre ${m[1]}`;
  if ((m = /^(\d{4})-S([12])$/.exec(period))) return `${m[2] === '1' ? '1.er' : '2.º'} semestre ${m[1]}`;
  if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(period))) return `${Number(m[3])} de ${MONTHS[Number(m[2]) - 1]} de ${m[1]}`;
  return period;
}

export function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' });
}

/** Estado del dato en lenguaje claro. */
export function statusLabel(s: string): string {
  switch (s) {
    case 'definitivo': return 'definitivo';
    case 'provisional': return 'provisional';
    case 'avance': return 'adelantado (avance)';
    case 'estimado': return 'estimado';
    case 'confidencial': return 'confidencial';
    default: return 'sin calificar por el organismo';
  }
}

export const isProvisional = (s: string) => s === 'provisional' || s === 'avance' || s === 'estimado';

export const PERIODICITY_LABEL: Record<string, string> = {
  mensual: 'Mensual', trimestral: 'Trimestral', anual: 'Anual', semestral: 'Semestral', diaria: 'Diaria', irregular: 'Irregular',
};
