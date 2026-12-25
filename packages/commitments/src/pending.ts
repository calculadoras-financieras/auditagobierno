// Qué hay pendiente en la base de datos. Una sola definición para el panel (owner-tasks.ts) y para el parte diario (parte.ts).
import { isExpired, plazoDue, type Plazo } from '@ag/core/deadlines';

/** Para completar «SELECT … FROM». */
export const PENDING_FROM = {
  boe: `boe_alerts WHERE status = 'pendiente'`,
  cm: `cm_alerts WHERE status = 'pendiente'`,
  news: `news_items WHERE status = 'pendiente'`,
  evaluations: 'v_pending_evaluations',
} as const;

/** Toma de posesión ya anotada como ocurrida en la legislatura de referencia. */
export const INAUGURATION_SQL = `SELECT e.event_date AS d FROM v_public_legislature_events e WHERE e.kind = 'toma_posesion' AND e.status = 'ocurrido'
                  AND e.legislature_id = (SELECT value FROM settings WHERE key = 'legislatura_referencia')`;

/** Promesas con un plazo propio y sin estado final. */
export const DEADLINES_SQL = `SELECT c.public_code, c.evaluation_status, m.formula_json FROM v_public_methodologies m JOIN commitments c ON c.id = m.commitment_id
                 WHERE m.formula_json LIKE '%"plazos"%' AND c.evaluation_status NOT IN ('cumplido', 'incumplido', 'suspendido_retirado')`;

export interface DeadlineRow { public_code: string; formula_json: string }
export interface ExpiredDeadline { code: string; que: string; due: string; partido: 'pp' | 'vox' | null }

/** Plazos vencidos (M-031: un plazo vencido no cambia el estado solo; una persona debe revisarlo). */
export function expiredDeadlines(rows: DeadlineRow[], inauguration: string | null, today: string): ExpiredDeadline[] {
  const out: ExpiredDeadline[] = [];
  for (const row of rows) {
    let plazos: Plazo[];
    try { plazos = (JSON.parse(row.formula_json) as { plazos?: Plazo[] }).plazos ?? []; } catch { continue; }
    for (const p of plazos) {
      const due = plazoDue(p, inauguration);
      if (due && isExpired(due, today)) out.push({ code: row.public_code, que: p.que, due, partido: p.partido ?? null });
    }
  }
  return out.sort((a, b) => a.code.localeCompare(b.code) || a.due.localeCompare(b.due));
}
