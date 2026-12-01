// Correcciones públicas desde el panel. Solo para compromisos PUBLICADOS y sus citas (lo que aún no está publicado
// se cambia en data/ y se vuelve a importar). Cada corrección deja una fila en `corrections` —visible en /correcciones
// y en la ficha— con lo que decía, lo que dice ahora y el motivo. La base de datos rechaza el cambio si falta esa fila.
import { sqlValue } from '@ag/indicators/sql';
import { pagesLabel } from './commitments.ts';

type Kind = 'texto' | 'texto_opcional' | 'fecha' | 'entero' | 'entero_opcional';

interface Field {
  entity: 'commitments' | 'statements';
  column: string;
  label: string;
  kind: Kind;
  max?: number;
}

/** Campos que se pueden corregir desde el panel (los de lista cerrada —tipo, área, origen…— se cambian en data/). */
export const CORRECTABLE: Record<string, Field> = {
  texto: { entity: 'commitments', column: 'normalized_text', label: 'Compromiso', kind: 'texto', max: 500 },
  objetivo: { entity: 'commitments', column: 'objective', label: 'Objetivo comprobable', kind: 'texto_opcional', max: 500 },
  plazo: { entity: 'commitments', column: 'deadline_text', label: 'Plazo', kind: 'texto_opcional', max: 200 },
  fecha_limite: { entity: 'commitments', column: 'deadline_date', label: 'Fecha límite', kind: 'fecha' },
  condicion: { entity: 'commitments', column: 'condition_text', label: 'Condición', kind: 'texto_opcional', max: 500 },
  administracion: { entity: 'commitments', column: 'competent_administration', label: 'Administración competente', kind: 'texto', max: 200 },
  cita: { entity: 'statements', column: 'quote_text', label: 'Cita', kind: 'texto', max: 1000 },
  pagina: { entity: 'statements', column: 'page_number', label: 'Página', kind: 'entero' },
  pagina_fin: { entity: 'statements', column: 'page_end', label: 'Página final', kind: 'entero_opcional' },
  segundo_inicio: { entity: 'statements', column: 'time_start_seconds', label: 'Segundo de inicio', kind: 'entero_opcional' },
  contexto: { entity: 'statements', column: 'context', label: 'Contexto', kind: 'texto_opcional', max: 500 },
};

const CODE = /^(PP|VOX|PPVOX|COAL|GOB)-[A-Z]{3}-\d{4}$/;
const STATEMENT = /^(pp|vox|ppvox|coal|gob)-[a-z]{3}-\d{4}--[a-z0-9-]{1,40}$/;

type Value = string | number | null;

export type CorrectionPlan =
  | { ok: false; message: string }
  | { ok: true; entity: Field['entity']; entityId: string; code: string; whatWas: string; whatIs: string; update: (userId: string) => string };

function parse(kind: Kind, raw: string, max = 1000): { ok: true; value: Value } | { ok: false; message: string } {
  const v = raw.trim().replace(/\s+/g, ' ');
  if (kind === 'entero' || kind === 'entero_opcional') {
    if (v === '' && kind === 'entero_opcional') return { ok: true, value: null };
    if (!/^\d{1,6}$/.test(v) || Number(v) < 1) return { ok: false, message: 'Escribe un número entero positivo.' };
    return { ok: true, value: Number(v) };
  }
  if (kind === 'fecha') {
    if (v === '') return { ok: true, value: null };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(`${v}T00:00:00Z`))) return { ok: false, message: 'La fecha debe tener la forma AAAA-MM-DD.' };
    return { ok: true, value: v };
  }
  if (v === '') return kind === 'texto_opcional' ? { ok: true, value: null } : { ok: false, message: 'Este campo no puede quedar vacío.' };
  if (v.length > max) return { ok: false, message: `Máximo ${max} caracteres.` };
  return { ok: true, value: v };
}

const show = (v: Value) => (v === null || v === '' ? '(vacío)' : String(v));

/** Valida la corrección y prepara lo que se publicará. No escribe nada. */
export async function correctionPlan(db: D1Database, target: string, campo: string, raw: string, reason: string): Promise<CorrectionPlan> {
  const f = CORRECTABLE[campo];
  if (!f) return { ok: false, message: 'Ese dato no se corrige desde el panel.' };
  if (reason.trim().length < 10) return { ok: false, message: 'Explica el motivo de la corrección (se publica; mínimo 10 caracteres).' };
  const parsed = parse(f.kind, raw, f.max);
  if (!parsed.ok) return parsed;
  const value = parsed.value;

  if (f.entity === 'commitments') {
    if (!CODE.test(target)) return { ok: false, message: 'Código de compromiso no válido.' };
    const c = await db.prepare(`SELECT id, public_code, workflow_status, ${f.column} AS v FROM commitments WHERE public_code = ?`).bind(target)
      .first<{ id: string; public_code: string; workflow_status: string; v: Value }>();
    if (!c) return { ok: false, message: 'El compromiso no existe.' };
    if (c.workflow_status !== 'publicado') return { ok: false, message: 'Aún no está publicado: se cambia en data/ sin corrección pública.' };
    if ((c.v ?? null) === value) return { ok: false, message: 'El valor nuevo es igual al actual.' };
    return {
      ok: true, entity: 'commitments', entityId: c.id, code: c.public_code,
      whatWas: `${f.label}: ${show(c.v)}`, whatIs: `${f.label}: ${show(value)}`,
      update: (u) => `UPDATE commitments SET ${f.column} = ${sqlValue(value)}, updated_by = ${sqlValue(u)}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ${sqlValue(c.id)};`,
    };
  }

  if (!STATEMENT.test(target)) return { ok: false, message: 'Cita no válida.' };
  const s = await db.prepare(
    `SELECT s.id, s.page_number, s.page_end, s.approved_at, ${f.column} AS v, p.acronym, c.public_code, c.workflow_status
       FROM statements s JOIN commitments c ON c.id = s.commitment_id JOIN parties p ON p.id = s.party_id WHERE s.id = ?`,
  ).bind(target).first<{ id: string; page_number: number | null; page_end: number | null; approved_at: string | null; v: Value; acronym: string; public_code: string; workflow_status: string }>();
  if (!s) return { ok: false, message: 'La cita no existe.' };
  if (s.workflow_status !== 'publicado' || !s.approved_at) return { ok: false, message: 'Esa cita aún no está publicada: se cambia en data/ sin corrección pública.' };
  if ((s.v ?? null) === value) return { ok: false, message: 'El valor nuevo es igual al actual.' };
  // Las páginas se describen como en la ficha («página 42» → «páginas 42–43»).
  let whatWas = `${f.label}: ${show(s.v)}`;
  let whatIs = `${f.label}: ${show(value)}`;
  if (campo === 'pagina' || campo === 'pagina_fin') {
    const from = campo === 'pagina' ? (value as number) : s.page_number;
    const to = campo === 'pagina_fin' ? (value as number | null) : s.page_end;
    if (to !== null && from !== null && to <= from) return { ok: false, message: 'La página final debe ser posterior a la inicial.' };
    whatWas = pagesLabel(s.page_number, s.page_end);
    whatIs = pagesLabel(from, to);
  }
  const prefix = `Cita de ${s.acronym}: `;
  return {
    ok: true, entity: 'statements', entityId: s.id, code: s.public_code, whatWas: prefix + whatWas, whatIs: prefix + whatIs,
    update: () => `UPDATE statements SET ${f.column} = ${sqlValue(value)}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ${sqlValue(s.id)};`,
  };
}
