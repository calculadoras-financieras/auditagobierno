// Consultas públicas de compromisos (solo vistas v_public_*).
import { withCurrentName } from '@ag/core';
import type { Objetivo, Plazo } from './legislature.ts';

export interface CommitmentListItem {
  id: string;
  public_code: string;
  origin: string;
  normalized_text: string;
  category_id: string;
  category_name: string;
  commitment_type: string;
  evaluation_status: string;
  deadline_text: string | null;
  deadline_date: string | null;
  parties: string; // siglas separadas por comas
  published_at: string;
  responsibility: string; // electoral | ejecutiva | ambas
  pending_review: number; // 1 = publicada por delegación del propietario y aún sin su revisión (M-028)
}

export interface Filters {
  partido?: string | undefined;
  categoria?: string | undefined;
  estado?: string | undefined;
  tipo?: string | undefined;
  /** Texto buscado (sin distinguir tildes ni mayúsculas). */
  q?: string | undefined;
}

const SAFE = /^[a-z0-9_-]{1,40}$/;
export function cleanFilters(params: URLSearchParams): Filters {
  const pick = (k: string) => {
    const v = params.get(k);
    return v && SAFE.test(v) ? v : undefined;
  };
  return { partido: pick('partido'), categoria: pick('categoria'), estado: pick('estado'), tipo: pick('tipo'), q: (params.get('q') ?? '').trim().slice(0, 60) || undefined };
}

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** Filtra la lista ya cargada (así cada combinación de filtros no cuesta otra consulta a la base de datos). */
export function filterCommitments(items: CommitmentListItem[], f: Filters): CommitmentListItem[] {
  const words = plain(f.q ?? '').split(/\s+/).filter(Boolean);
  return items.filter((c) =>
    (!f.partido || c.parties.toLowerCase().split(', ').includes(f.partido))
    && (!f.categoria || c.category_id === f.categoria)
    && (!f.estado || c.evaluation_status === f.estado)
    && (!f.tipo || c.commitment_type === f.tipo)
    && words.every((w) => plain(`${c.normalized_text} ${c.category_name} ${c.public_code}`).includes(w)));
}

export async function listCommitments(db: D1Database, f: Filters): Promise<CommitmentListItem[]> {
  const where: string[] = [];
  const binds: string[] = [];
  if (f.partido) { where.push('EXISTS (SELECT 1 FROM commitment_parties cp WHERE cp.commitment_id = c.id AND cp.party_id = ?)'); binds.push(f.partido); }
  if (f.categoria) { where.push('c.category_id = ?'); binds.push(f.categoria); }
  if (f.estado) { where.push('c.evaluation_status = ?'); binds.push(f.estado); }
  if (f.tipo) { where.push('c.commitment_type = ?'); binds.push(f.tipo); }
  const { results } = await db
    .prepare(
      `SELECT c.id, c.public_code, c.origin, c.normalized_text, c.category_id, cat.name AS category_name, c.commitment_type,
              c.evaluation_status, c.deadline_text, c.deadline_date, c.published_at, c.responsibility,
              (SELECT group_concat(p.acronym, ', ') FROM commitment_parties cp JOIN parties p ON p.id = cp.party_id WHERE cp.commitment_id = c.id) AS parties,
              EXISTS (SELECT 1 FROM v_pending_review v WHERE v.commitment_id = c.id) AS pending_review
         FROM v_public_commitments c JOIN categories cat ON cat.id = c.category_id
        ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
        ORDER BY cat.position, c.public_code`,
    )
    .bind(...binds)
    .all<CommitmentListItem>();
  return results;
}

export async function filterOptions(db: D1Database) {
  const [parties, categories] = await db.batch([
    db.prepare(`SELECT p.party_id AS id, p.acronym, COUNT(*) AS n FROM v_public_commitment_parties p GROUP BY p.party_id, p.acronym ORDER BY p.acronym`),
    db.prepare(`SELECT cat.id, cat.name, COUNT(*) AS n FROM v_public_commitments c JOIN categories cat ON cat.id = c.category_id GROUP BY cat.id ORDER BY cat.position`),
  ]);
  return {
    parties: (parties?.results ?? []) as { id: string; acronym: string; n: number }[],
    categories: (categories?.results ?? []) as { id: string; name: string; n: number }[],
  };
}

export interface CommitmentDetail extends CommitmentListItem {
  objective: string | null;
  territorial_scope: string | null;
  competent_administration: string;
  responsibility: string;
  condition_text: string | null;
  last_evaluated_at: string | null;
  approved_at: string;
}

export interface PublicStatement {
  id: string;
  party_acronym: string;
  quote_text: string;
  statement_kind: string;
  condition_text: string | null;
  statement_date: string | null;
  context: string | null;
  page_number: number | null;
  page_end: number | null;
  time_start_seconds: number | null;
  verification_status: string;
  extracted_by: string;
  evidence_id: string;
  ev_kind: string;
  ev_title: string | null;
  ev_url: string;
  ev_author: string | null;
  ev_outlet: string | null;
  ev_published: string | null;
  ev_accessed: string;
  ev_sha256: string | null;
  ev_archived: string | null;
  ev_link_status: string;
  ev_license: string | null;
}

export async function getCommitment(db: D1Database, code: string) {
  const c = await db
    .prepare(
      `SELECT c.*, cat.name AS category_name,
              (SELECT group_concat(p.acronym, ', ') FROM commitment_parties cp JOIN parties p ON p.id = cp.party_id WHERE cp.commitment_id = c.id) AS parties,
              EXISTS (SELECT 1 FROM v_pending_review v WHERE v.commitment_id = c.id) AS pending_review
         FROM v_public_commitments c JOIN categories cat ON cat.id = c.category_id WHERE c.public_code = ?`,
    )
    .bind(code)
    .first<CommitmentDetail>();
  if (!c) return null;
  const [statements, indicators, history, evaluation, methodology, corrections, evalEvidences] = await db.batch([
    db.prepare(
      `SELECT s.id, p.acronym AS party_acronym, s.quote_text, s.statement_kind, s.condition_text, s.statement_date, s.context, s.page_number, s.page_end,
              s.time_start_seconds, s.verification_status, s.extracted_by, s.evidence_id,
              e.kind AS ev_kind, e.title AS ev_title, e.original_url AS ev_url, e.author AS ev_author, e.outlet_or_body AS ev_outlet,
              e.published_date AS ev_published, e.accessed_at AS ev_accessed, e.sha256 AS ev_sha256, e.archived_copy_url AS ev_archived,
              e.link_status AS ev_link_status, e.license_note AS ev_license
         FROM v_public_statements s JOIN parties p ON p.id = s.party_id JOIN v_public_evidences e ON e.id = s.evidence_id
        WHERE s.commitment_id = ? ORDER BY s.statement_date, s.id`,
    ).bind(c.id),
    db.prepare(
      `SELECT i.id, i.name, i.organism, i.unit, ci.relation, ci.note FROM commitment_indicators ci JOIN v_public_indicators i ON i.id = ci.indicator_id WHERE ci.commitment_id = ?`,
    ).bind(c.id),
    db.prepare(`SELECT changed_at, snapshot_before, snapshot_after FROM commitment_history WHERE commitment_id = ? ORDER BY id`).bind(c.id),
    db.prepare(`SELECT * FROM v_public_evaluations WHERE commitment_id = ? ORDER BY evaluated_at DESC, id DESC`).bind(c.id),
    db.prepare(`SELECT version, description_plain, formula_json, criteria_json, approved_at FROM v_public_methodologies WHERE commitment_id = ? ORDER BY version DESC LIMIT 1`).bind(c.id),
    // Correcciones del compromiso y de sus citas.
    db.prepare(`SELECT corrected_at FROM v_public_corrections WHERE public_code = ? ORDER BY corrected_at DESC`).bind(c.public_code),
    db.prepare(`SELECT x.* FROM v_public_evaluation_evidences x JOIN evaluations e ON e.id = x.evaluation_id WHERE e.commitment_id = ?`).bind(c.id),
  ]);
  const evaluations = (evaluation?.results ?? []) as PublicEvaluation[];
  const evs = (evalEvidences?.results ?? []) as PublicEvaluationEvidence[];
  const m = (methodology?.results?.[0] ?? null) as { version: number; description_plain: string; formula_json: string; criteria_json: string; approved_at: string } | null;
  return {
    commitment: c,
    statements: (statements?.results ?? []) as PublicStatement[],
    indicators: (indicators?.results ?? []) as { id: string; name: string; organism: string; unit: string; relation: string; note: string | null }[],
    history: (history?.results ?? []) as { changed_at: string; snapshot_before: string; snapshot_after: string }[],
    evaluation: evaluations[0] ?? null,
    /** Historial completo de evaluaciones aprobadas (la más reciente primero), cada una con sus pruebas oficiales. */
    evaluations: evaluations.map((e) => ({ ...e, evidences: evs.filter((x) => x.evaluation_id === e.id) })),
    corrections: ((corrections?.results ?? []) as { corrected_at: string }[]).map((r) => r.corrected_at),
    methodology: m ? { ...m, description_plain: withCurrentName(m.description_plain), detail: parseJson<MethodologyDetail>(withCurrentName(m.formula_json)), criteria: parseJson<Record<string, string>>(withCurrentName(m.criteria_json)) } : null,
  };
}

export const ORIGIN_LABEL: Record<string, string> = {
  individual: 'Compromiso de un partido',
  compartido: 'Compromiso compartido (cada partido lo prometió por separado)',
  acuerdo_coalicion: 'Incluido en un acuerdo de coalición',
  medida_gobierno: 'Medida anunciada por el Gobierno',
};
export const TYPE_LABEL: Record<string, string> = {
  legislativo: 'Legislativo', cuantitativo: 'Cuantitativo', cualitativo: 'Cualitativo',
  presupuestario: 'Presupuestario', administrativo: 'Administrativo', institucional: 'Institucional',
};
export const ADMIN_LABEL: Record<string, string> = {
  estatal: 'Estatal', autonomica: 'Autonómica', local: 'Local', compartida: 'Compartida entre administraciones', europea: 'Unión Europea', desconocida: 'Sin determinar',
};
export const RESPONSIBILITY_LABEL: Record<string, string> = {
  electoral: 'Electoral (promesa de campaña)', ejecutiva: 'Ejecutiva (del Gobierno)', ambas: 'Electoral y ejecutiva',
};
export const STATEMENT_KIND_LABEL: Record<string, string> = {
  promesa_explicita: 'Promesa explícita', compromiso_condicionado: 'Compromiso condicionado', objetivo_general: 'Objetivo general verificable',
  intencion_politica: 'Intención política', opinion: 'Opinión', declaracion_descriptiva: 'Declaración descriptiva',
  propuesta_tercero: 'Propuesta de un tercero', pregunta_entrevistador: 'Pregunta de un entrevistador',
};
/** Tipos de declaración que generan compromiso (M-002). El resto se muestra solo como contexto (M-026). */
export const PROMISE_KINDS = new Set(['promesa_explicita', 'compromiso_condicionado', 'objetivo_general']);
export const isPromise = (kind: string) => PROMISE_KINDS.has(kind);

export const EVIDENCE_KIND_LABEL: Record<string, string> = {
  video: 'Vídeo', entrevista: 'Entrevista', debate: 'Debate', programa_electoral: 'Programa electoral', documento: 'Documento',
  publicacion: 'Publicación', diario_sesiones: 'Diario de sesiones', intervencion_parlamentaria: 'Intervención parlamentaria',
  norma_juridica: 'Norma jurídica', estadistica_oficial: 'Estadística oficial',
};

/** Campos cambiados entre dos versiones del historial (solo los que se muestran en público). */
const PUBLIC_FIELDS: Record<string, string> = {
  normalized_text: 'texto del compromiso', objective: 'objetivo', deadline_text: 'plazo', deadline_date: 'fecha límite',
  commitment_type: 'tipo', category_id: 'categoría', evaluation_status: 'estado de cumplimiento', workflow_status: 'estado de publicación',
  condition_text: 'condición', competent_administration: 'administración competente',
};
export function changedFields(before: string, after: string): string[] {
  try {
    const b = JSON.parse(before) as Record<string, unknown>;
    const a = JSON.parse(after) as Record<string, unknown>;
    return Object.keys(PUBLIC_FIELDS).filter((k) => b[k] !== a[k]).map((k) => PUBLIC_FIELDS[k]!);
  } catch {
    return [];
  }
}

export interface PublicEvaluation {
  id: string; evaluated_at: string; approved_at: string; status: string; justification: string; progress_pct: number | null;
  data_reference_date: string | null; current_value: number | null; target_value: number | null; unit: string | null;
}
export interface PublicEvaluationEvidence {
  evaluation_id: string; evidence_id: string; kind: string; original_url: string; title: string | null; outlet_or_body: string | null;
  published_date: string | null; relevant_excerpt: string | null; archived_copy_url: string | null;
}

export interface MethodologyDetail {
  periodo: { inicio: string; fin: string; plazo_propio_texto: string | null };
  fuentes: { nombre: string; url: string | null }[];
  normas_afectadas: { boe_id: string; titulo: string }[];
  indicadores: { id: string; uso: string }[];
  hitos: string[];
  formula: { tipo: string; descripcion: string };
  comprobacion_automatica: string | null;
  plazos?: Plazo[];
  objetivo?: Objetivo;
}

function parseJson<T>(s: string | null): T | null {
  if (!s) return null;
  try {
    return JSON.parse(s) as T;
  } catch {
    return null;
  }
}

/** «página 42» o «páginas 42–43» (cita que continúa en la página siguiente). */
export const pagesLabel = (from: number | null, to: number | null, short = false): string =>
  from === null ? '' : to && to > from ? `${short ? 'págs.' : 'páginas'} ${from}–${to}` : `${short ? 'pág.' : 'página'} ${from}`;
