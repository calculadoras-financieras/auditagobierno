// Metodologías de evaluación de compromisos (data/metodologias/<CÓDIGO>.json).
// Una metodología dice, ANTES de evaluar, cómo se medirá, con qué fuentes y qué cuenta como cada estado.
// No se puede evaluar un compromiso sin metodología aprobada (disparador de la migración 0005).
import { z } from 'zod';
import { COMMITMENT_TYPES, EVALUATION_STATUSES } from '@ag/core';
import { insertSql, sqlValue } from '@ag/indicators/sql';
import type { Db } from '@ag/indicators';
import { commitmentId } from './ids.ts';

const text = (min: number) => z.string().min(min);

export const MethodologyFileSchema = z.object({
  codigo: z.string().regex(/^(PP|VOX|PPVOX|COAL|GOB)-[A-Z]{3}-\d{4}$/),
  version: z.number().int().min(1),
  tipo: z.enum(COMMITMENT_TYPES),
  /** Explicación pública en lenguaje claro. */
  descripcion: text(80),
  periodo: z.object({
    inicio: z.literal('toma_de_posesion'), // la evaluación empieza con el nuevo Gobierno (fecha oficial del BOE)
    fin: z.enum(['fin_legislatura', 'plazo_propio']),
    plazo_propio_texto: z.string().nullable(),
  }).strict().refine((p) => p.fin !== 'plazo_propio' || !!p.plazo_propio_texto, { message: 'Falta el texto del plazo propio' }),
  fuentes: z.array(z.object({ nombre: text(3), url: z.string().url().nullable() }).strict()).min(1),
  normas_afectadas: z.array(z.object({
    boe_id: z.string().regex(/^BOE-A-\d{4}-\d+$/),
    titulo: text(10),
  }).strict()),
  indicadores: z.array(z.object({ id: z.string(), uso: text(10) }).strict()),
  hitos: z.array(text(10)),
  /** Plazos con fecha calculable (opcional): días o meses desde la toma de posesión, o una fecha fija.
   *  `partido`: solo en promesas compartidas, si el plazo lo dio uno de los partidos. */
  plazos: z.array(z.union([
    z.object({ que: text(5), desde: z.literal('toma_de_posesion'), dias: z.number().int().min(1).max(1500), partido: z.enum(['pp', 'vox']).optional() }).strict(),
    z.object({ que: text(5), desde: z.literal('toma_de_posesion'), meses: z.number().int().min(1).max(60), partido: z.enum(['pp', 'vox']).optional() }).strict(),
    z.object({ que: text(5), fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), partido: z.enum(['pp', 'vox']).optional() }).strict(),
  ])).optional(),
  /** Meta numérica (opcional) para la barra de ritmo: suma del indicador desde la toma de posesión. */
  objetivo: z.object({
    valor: z.number().positive(),
    unidad: text(3),
    indicador: z.string(),
    calculo: z.literal('suma_desde_toma'),
  }).strict().optional(),
  formula: z.object({
    tipo: z.enum(['hitos', 'progreso_hacia_objetivo', 'comparacion_inicio_fin', 'cumplimiento_anual', 'publicacion_norma']),
    descripcion: text(20),
  }).strict(),
  /** Qué significa cada estado PARA ESTE compromiso. Obligatorio para los 8 estados. */
  criterios: z.object(Object.fromEntries(EVALUATION_STATUSES.map((s) => [s, text(15)])) as Record<(typeof EVALUATION_STATUSES)[number], z.ZodString>).strict(),
  /** Lo que el sistema puede comprobar sin intervención humana (p. ej. derogación en la API del BOE). */
  comprobacion_automatica: z.string().nullable(),
  /** Decisiones o dudas para el propietario (no se publican). */
  notas_revision: z.string().nullable(),
}).strict();
export type MethodologyFile = z.infer<typeof MethodologyFileSchema>;

export const methodologyId = (codigo: string, version: number) => `${codigo.toLowerCase()}--m${version}`;

function rowOf(m: MethodologyFile) {
  return {
    commitment_type: m.tipo,
    description_plain: m.descripcion,
    formula_json: JSON.stringify({
      periodo: m.periodo, fuentes: m.fuentes, normas_afectadas: m.normas_afectadas, indicadores: m.indicadores,
      hitos: m.hitos, formula: m.formula, comprobacion_automatica: m.comprobacion_automatica,
      ...(m.plazos ? { plazos: m.plazos } : {}), ...(m.objetivo ? { objetivo: m.objetivo } : {}),
    }),
    criteria_json: JSON.stringify(m.criterios),
  };
}

export interface MethodologySyncReport { created: string[]; updated: string[]; unchanged: string[]; errors: string[] }

/** Importa metodologías SIN aprobarlas. Una ya aprobada no se modifica: hay que crear una versión nueva. */
export async function syncMethodologies(db: Db, items: MethodologyFile[]): Promise<MethodologySyncReport> {
  const rep: MethodologySyncReport = { created: [], updated: [], unchanged: [], errors: [] };
  const commitments = new Map((await db.query<{ id: string; commitment_type: string }>('SELECT id, commitment_type FROM commitments')).map((r) => [r.id, r]));
  const indicators = new Set((await db.query<{ id: string }>('SELECT id FROM indicators')).map((r) => r.id));
  const existing = new Map((await db.query<{ id: string; description_plain: string; formula_json: string; criteria_json: string; approved: number }>(
    'SELECT m.*, (SELECT COUNT(*) FROM methodology_approvals a WHERE a.methodology_id = m.id) AS approved FROM methodologies m',
  )).map((r) => [r.id, r]));
  const statements: string[] = [];
  for (const m of items) {
    const cid = commitmentId(m.codigo);
    const c = commitments.get(cid);
    if (!c) { rep.errors.push(`${m.codigo}: el compromiso no existe en la base de datos (importe antes los compromisos)`); continue; }
    if (c.commitment_type !== m.tipo) { rep.errors.push(`${m.codigo}: tipo ${m.tipo} distinto del compromiso (${c.commitment_type})`); continue; }
    for (const i of m.indicadores) if (!indicators.has(i.id)) rep.errors.push(`${m.codigo}: indicador desconocido ${i.id}`);
    if (m.objetivo && !m.indicadores.some((i) => i.id === m.objetivo!.indicador)) rep.errors.push(`${m.codigo}: el indicador de la meta debe figurar en «indicadores»`);
    const id = methodologyId(m.codigo, m.version);
    const row = rowOf(m);
    const cur = existing.get(id);
    if (!cur) {
      if (m.version > 1 && !existing.has(methodologyId(m.codigo, m.version - 1))) {
        rep.errors.push(`${m.codigo}: falta la versión ${m.version - 1}`);
        continue;
      }
      statements.push(
        insertSql('methodologies', { id, commitment_id: cid, version: m.version, ...row, created_by: 'system:importacion-datos' }),
        insertSql('audit_log', { actor: 'system:importacion-datos', action: 'importar', entity: 'methodologies', entity_id: id, note: 'Metodología en revisión' }),
      );
      rep.created.push(m.codigo);
    } else if (cur.description_plain === row.description_plain && cur.formula_json === row.formula_json && cur.criteria_json === row.criteria_json) {
      rep.unchanged.push(m.codigo);
    } else if (cur.approved) {
      rep.errors.push(`${m.codigo}: la versión ${m.version} ya está aprobada y no se modifica; cree la versión ${m.version + 1}`);
    } else {
      statements.push(`UPDATE methodologies SET description_plain = ${sqlValue(row.description_plain)}, formula_json = ${sqlValue(row.formula_json)}, criteria_json = ${sqlValue(row.criteria_json)} WHERE id = ${sqlValue(id)};`);
      rep.updated.push(m.codigo);
    }
  }
  if (rep.errors.length === 0) await db.exec(statements);
  return rep;
}

/** Aprobación humana de una metodología; si sustituye a una versión anterior, la marca como sustituida. */
export function approveMethodologySql(codigo: string, version: number, userId: string, note: string): string[] {
  const id = methodologyId(codigo, version);
  const out = [
    insertSql('methodology_approvals', { methodology_id: id, approved_by: userId }),
    insertSql('audit_log', { actor: userId, action: 'aprobar', entity: 'methodologies', entity_id: id, note }),
  ];
  if (version > 1) {
    out.push(`UPDATE methodologies SET superseded_by = ${sqlValue(id)} WHERE id = ${sqlValue(methodologyId(codigo, version - 1))} AND superseded_by IS NULL;`);
  }
  return out;
}
