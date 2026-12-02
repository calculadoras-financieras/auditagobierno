// Propuestas de evaluación de compromisos (data/evaluaciones/<CÓDIGO>/<id>.json).
// Una propuesta la prepara el asistente (o un editor) con el estado, la explicación y las pruebas OFICIALES
// (BOE, Consejo de Ministros, Cortes, estadística oficial: una noticia no basta). Se carga SIN aprobar y una persona la
// aprueba o la rechaza en el panel (Evaluaciones). La base de datos impide evaluar antes de la toma de posesión, aprobar
// un estado afirmativo sin prueba aprobada y modificar o borrar nada (migraciones 0005 y 0022).
import { z } from 'zod';
import { EVALUATION_STATUSES } from '@ag/core';
import { insertSql, sqlValue } from '@ag/indicators/sql';
import type { Db } from '@ag/indicators';
import { commitmentId } from './ids.ts';
import { methodologyId } from './methodology.ts';

const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{1,79}$/, 'Solo minúsculas, números y guiones');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha en formato AAAA-MM-DD');

/** Tipos de prueba admitidos para evaluar: fuentes oficiales (no prensa). */
export const EVALUATION_EVIDENCE_KINDS = ['norma_juridica', 'documento', 'estadistica_oficial', 'diario_sesiones', 'intervencion_parlamentaria'] as const;

export const EvaluationFileSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+--\d{8}-\d{2}$/, 'Formato: <código en minúsculas>--AAAAMMDD-NN'),
  codigo: z.string().regex(/^(PP|VOX|PPVOX|COAL|GOB)-[A-Z]{3}-\d{4}$/),
  metodologia_version: z.number().int().min(1),
  estado: z.enum(EVALUATION_STATUSES),
  /** Explicación pública en lenguaje claro: qué se ha comprobado y por qué corresponde este estado según la metodología. */
  justificacion: z.string().min(40).max(1500),
  /** Fecha a la que se refieren los hechos o el dato (AAAA-MM-DD). */
  fecha_referencia: isoDate,
  pruebas: z.array(z.object({
    id: slug,
    tipo: z.enum(EVALUATION_EVIDENCE_KINDS),
    url: z.string().url().startsWith('https://'),
    titulo: z.string().min(5),
    organismo: z.string().min(2),
    fecha_publicacion: isoDate,
    /** Cita breve (derechos de autor: fragmento corto, no reproducción). */
    extracto: z.string().max(300).nullable(),
  }).strict()),
  /** Valores numéricos (solo compromisos cuantitativos); el porcentaje se calcula con código determinista. */
  valores: z.object({
    base: z.number().nullable(), objetivo: z.number().nullable(), actual: z.number().nullable(), unidad: z.string().nullable(),
  }).strict().nullable(),
  preparada_por: z.string().min(2),
  notas_revision: z.string().nullable(),
}).strict()
  .refine((e) => e.id.startsWith(`${e.codigo.toLowerCase()}--`), { message: 'El id debe empezar por el código del compromiso' })
  .refine((e) => ['no_evaluable', 'sin_avances_acreditados'].includes(e.estado) || e.pruebas.length > 0, { message: 'Este estado necesita al menos una prueba oficial' });
export type EvaluationFile = z.infer<typeof EvaluationFileSchema>;

export interface EvaluationLoadReport { created: string[]; skipped: string[]; errors: string[] }

/** Prepara las instrucciones para cargar propuestas (sin aprobar). Las que ya existen no se tocan. */
export async function planEvaluations(db: Db, files: EvaluationFile[], today: string): Promise<{ statements: string[]; report: EvaluationLoadReport }> {
  const report: EvaluationLoadReport = { created: [], skipped: [], errors: [] };
  const statements: string[] = [];
  const existing = new Set((await db.query<{ id: string }>('SELECT id FROM evaluations')).map((r) => r.id));
  const evidences = new Map((await db.query<{ id: string; original_url: string }>('SELECT id, original_url FROM evidences')).map((r) => [r.id, r.original_url]));
  const published = new Set((await db.query<{ id: string }>(`SELECT id FROM commitments WHERE workflow_status = 'publicado'`)).map((r) => r.id));
  const current = new Map((await db.query<{ commitment_id: string; version: number }>('SELECT commitment_id, MAX(version) AS version FROM v_public_methodologies GROUP BY commitment_id')).map((r) => [r.commitment_id, r.version]));
  for (const f of files) {
    if (existing.has(f.id)) { report.skipped.push(f.id); continue; }
    const cid = commitmentId(f.codigo);
    if (!published.has(cid)) { report.errors.push(`${f.id}: el compromiso ${f.codigo} no está publicado`); continue; }
    if (current.get(cid) !== f.metodologia_version) {
      report.errors.push(`${f.id}: la metodología vigente de ${f.codigo} es la versión ${current.get(cid) ?? 'ninguna'}, no la ${f.metodologia_version}`);
      continue;
    }
    for (const p of f.pruebas) {
      const have = evidences.get(p.id);
      if (have && have !== p.url) { report.errors.push(`${f.id}: la prueba ${p.id} ya existe con otro enlace`); continue; }
      if (!have) {
        statements.push(insertSql('evidences', {
          id: p.id, kind: p.tipo, original_url: p.url, title: p.titulo, author: p.organismo, outlet_or_body: p.organismo,
          published_date: p.fecha_publicacion, accessed_at: today, relevant_excerpt: p.extracto, is_primary_source: 1,
          license_note: 'Documento oficial: se enlaza el original y, como mucho, se cita un fragmento breve.', created_by: f.preparada_por,
        }));
        evidences.set(p.id, p.url);
      }
    }
    const v = f.valores;
    statements.push(insertSql('evaluations', {
      id: f.id, commitment_id: cid, methodology_id: methodologyId(f.codigo, f.metodologia_version), status: f.estado,
      baseline_value: v?.base ?? null, target_value: v?.objetivo ?? null, current_value: v?.actual ?? null, unit: v?.unidad ?? null,
      data_reference_date: f.fecha_referencia, justification: f.justificacion, evaluated_by: f.preparada_por,
    }));
    for (const p of f.pruebas) statements.push(`INSERT INTO evaluation_evidences (evaluation_id, evidence_id) VALUES (${sqlValue(f.id)}, ${sqlValue(p.id)});`);
    report.created.push(f.id);
  }
  return { statements, report };
}
