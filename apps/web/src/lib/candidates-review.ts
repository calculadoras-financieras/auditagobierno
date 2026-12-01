// Fase 14 — Bandeja de revisión de candidatos (panel privado). Los candidatos los detecta el buscador de reglas
// (Fase 13) y nunca se publican: aquí una persona los acepta, los rechaza (con motivo) o los marca como duplicados.
// Se revisan agrupados por medida del programa y ordenados por los temas que más preocupan según el CIS (M-017).

export interface CandidateRow {
  id: string;
  proposed_kind: string;
  quote_text: string;
  party_id: string;
  party: string;
  category_id: string | null;
  quantitative_target: string | null;
  deadline_text: string | null;
  condition_text: string | null;
  confidence: number | null;
  rationale: string | null;
  status: string;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  possible_duplicate_of: string | null;
  duplicate_code: string | null;
  evidence_id: string | null;
  evidence_title: string | null;
  evidence_url: string | null;
  page_number: number | null;
  measure: string | null;
}

export interface CandidateGroup {
  key: string; // ancla estable de la medida
  party: string;
  evidenceTitle: string | null;
  pdfUrl: string | null; // enlace a la página exacta del documento original
  page: number | null;
  measure: string | null;
  categoryId: string | null; // área de la frase con mayor puntuación (orientativa)
  maxConfidence: number;
  items: CandidateRow[];
}

export const KIND_LABEL: Record<string, string> = {
  promesa_explicita: 'Promesa', compromiso_condicionado: 'Condicionado', intencion_politica: 'Intención (no es compromiso)',
  objetivo_general: 'Objetivo general', opinion: 'Opinión', declaracion_descriptiva: 'Descripción',
};
export const STATUS_LABEL: Record<string, string> = { pendiente: 'Pendientes', aceptado: 'Aceptados', rechazado: 'Rechazados', duplicado: 'Duplicados' };

export async function loadCandidates(db: D1Database, status: string, party?: string): Promise<CandidateRow[]> {
  const st = STATUS_LABEL[status] ? status : 'pendiente';
  const pt = party && /^[a-z]{2,10}$/.test(party) ? party : null;
  const { results } = await db
    .prepare(
      `SELECT c.id, c.proposed_kind, c.quote_text, c.party_id, p.acronym AS party, c.category_id, c.quantitative_target, c.deadline_text,
              c.condition_text, c.confidence, c.rationale, c.status, c.review_note, c.reviewed_by, c.reviewed_at,
              c.possible_duplicate_of, d.public_code AS duplicate_code, c.evidence_id, e.title AS evidence_title,
              e.original_url AS evidence_url, c.page_number, c.measure
         FROM candidates c
         JOIN parties p ON p.id = c.party_id
         LEFT JOIN evidences e ON e.id = c.evidence_id
         LEFT JOIN commitments d ON d.id = c.possible_duplicate_of
        WHERE c.status = ?1 ${pt ? 'AND c.party_id = ?2' : ''}
        ORDER BY c.evidence_id, c.page_number, c.measure, c.confidence DESC`,
    )
    .bind(...(pt ? [st, pt] : [st]))
    .all<CandidateRow>();
  return results;
}

const pdfPage = (url: string | null, page: number | null) => (url && page ? `${url.split('#')[0]}#page=${page}` : url);

/** Agrupa por medida (o por página si la frase no está en una medida numerada). */
export function groupCandidates(rows: CandidateRow[]): CandidateGroup[] {
  const map = new Map<string, CandidateGroup>();
  for (const r of rows) {
    const key = `${r.evidence_id ?? 'sin-doc'}-p${r.page_number ?? 0}-${r.measure ? `m${r.measure}` : 'x'}`.replace(/[^a-z0-9-]/gi, '');
    const g = map.get(key) ?? {
      key, party: r.party, evidenceTitle: r.evidence_title, pdfUrl: pdfPage(r.evidence_url, r.page_number),
      page: r.page_number, measure: r.measure, categoryId: null, maxConfidence: -1, items: [],
    };
    g.items.push(r);
    if ((r.confidence ?? 0) > g.maxConfidence) { g.maxConfidence = r.confidence ?? 0; g.categoryId = r.category_id ?? g.categoryId; }
    if (!g.categoryId && r.category_id) g.categoryId = r.category_id;
    map.set(key, g);
  }
  // Dentro de cada medida: primero los compromisos posibles por puntuación; las intenciones al final.
  for (const g of map.values()) g.items.sort((a, b) => Number(a.proposed_kind === 'intencion_politica') - Number(b.proposed_kind === 'intencion_politica') || (b.confidence ?? 0) - (a.confidence ?? 0));
  return [...map.values()];
}

/**
 * Orden de revisión de las áreas: primero las del barómetro del CIS (de más a menos preocupación), después el resto
 * en el orden oficial de áreas, y al final las medidas sin área reconocida.
 */
export function areaOrder(cisAreas: string[], categoryOrder: string[]): string[] {
  return [...cisAreas, ...categoryOrder.filter((c) => !cisAreas.includes(c)), 'sin-area'];
}

export function areaSummary(groups: CandidateGroup[], order: string[]) {
  const count = new Map<string, { groups: number; items: number }>();
  for (const g of groups) {
    const k = g.categoryId ?? 'sin-area';
    const c = count.get(k) ?? { groups: 0, items: 0 };
    c.groups += 1;
    c.items += g.items.length;
    count.set(k, c);
  }
  return order.filter((k) => count.has(k)).map((k) => ({ categoryId: k, ...count.get(k)! }));
}

export function groupsForArea(groups: CandidateGroup[], area: string): CandidateGroup[] {
  return groups
    .filter((g) => (g.categoryId ?? 'sin-area') === area)
    .sort((a, b) => b.maxConfidence - a.maxConfidence || (a.page ?? 0) - (b.page ?? 0));
}
