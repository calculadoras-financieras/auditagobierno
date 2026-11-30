// Conversión de periodos al formato común y cálculo de fechas de inicio y fin.
// Si llega un formato desconocido se lanza un error: nunca se adivina un periodo.

const pad = (n: number) => String(n).padStart(2, '0');
const lastDayOfMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

export interface PeriodRange {
  period: string;
  periodStart: string;
  periodEnd: string;
}

export function monthly(year: number, month: number): PeriodRange {
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new Error(`Mes no válido: ${month}`);
  return {
    period: `${year}-${pad(month)}`,
    periodStart: `${year}-${pad(month)}-01`,
    periodEnd: `${year}-${pad(month)}-${pad(lastDayOfMonth(year, month))}`,
  };
}

export function quarterly(year: number, q: number): PeriodRange {
  if (!Number.isInteger(q) || q < 1 || q > 4) throw new Error(`Trimestre no válido: ${q}`);
  const endMonth = q * 3;
  return {
    period: `${year}-Q${q}`,
    periodStart: `${year}-${pad(endMonth - 2)}-01`,
    periodEnd: `${year}-${pad(endMonth)}-${pad(lastDayOfMonth(year, endMonth))}`,
  };
}

export function semester(year: number, s: number): PeriodRange {
  if (s !== 1 && s !== 2) throw new Error(`Semestre no válido: ${s}`);
  return {
    period: `${year}-S${s}`,
    periodStart: s === 1 ? `${year}-01-01` : `${year}-07-01`,
    periodEnd: s === 1 ? `${year}-06-30` : `${year}-12-31`,
  };
}

export function annual(year: number): PeriodRange {
  return { period: String(year), periodStart: `${year}-01-01`, periodEnd: `${year}-12-31` };
}

/** Periodos del INE en formato "amigable" (tip=A): M01–M12, T1–T4, S1–S2, A. */
export function fromIne(year: number, t3Periodo: string): PeriodRange {
  const p = t3Periodo.trim().toUpperCase();
  let m: RegExpMatchArray | null;
  if ((m = /^M(\d{1,2})$/.exec(p))) return monthly(year, Number(m[1]));
  if ((m = /^T([1-4])$/.exec(p))) return quarterly(year, Number(m[1]));
  if ((m = /^S([12])$/.exec(p))) return semester(year, Number(m[1]));
  if (p === 'A' || p === 'ANUAL') return annual(year);
  throw new Error(`Periodo del INE no reconocido: "${t3Periodo}"`);
}

/** Periodos de Eurostat: 2026, 2026-Q2, 2026-S1, 2026-10 (y 2026M10 por compatibilidad). */
export function fromEurostat(code: string): PeriodRange {
  let m: RegExpMatchArray | null;
  if ((m = /^(\d{4})$/.exec(code))) return annual(Number(m[1]));
  if ((m = /^(\d{4})-?Q([1-4])$/.exec(code))) return quarterly(Number(m[1]), Number(m[2]));
  if ((m = /^(\d{4})-?S([12])$/.exec(code))) return semester(Number(m[1]), Number(m[2]));
  if ((m = /^(\d{4})-?M?(\d{2})$/.exec(code))) return monthly(Number(m[1]), Number(m[2]));
  throw new Error(`Periodo de Eurostat no reconocido: "${code}"`);
}
