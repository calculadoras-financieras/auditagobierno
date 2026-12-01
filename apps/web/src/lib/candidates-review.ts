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
  duplicate_of_candidate: string | null;
  triage: 'clara' | 'dudosa' | 'vaga' | null; // preselección del asistente (M-025); no es una revisión
  triage_note: string | null;
  triage_code: string | null; // ficha preparada que la recoge
  owner_note: string | null; // «Mi criterio»: instrucción del propietario al asistente
}

/**
 * Una MEDIDA a revisar (decisión del propietario, 01-12-2026: no se registran dos medidas duplicadas; si una promesa se
 * repite, sus frases se conservan como declaraciones adicionales). Agrupa todas las frases de una medida numerada del
 * programa y, con una regla estricta de texto, la misma promesa repetida en otra medida o página del MISMO partido.
 */
export interface CandidateGroup {
  key: string; // ancla estable de la medida
  party: string;
  partyId: string;
  evidenceTitle: string | null;
  pdfUrl: string | null; // enlace a la página exacta del documento original (la de la frase principal)
  page: number | null;
  pages: number[]; // todas las páginas en las que aparece
  measure: string | null;
  measures: string[];
  loose: boolean; // frases fuera de una medida numerada (introducciones, resúmenes)
  merged: boolean; // incluye la misma promesa repetida en otra medida o página
  headline: CandidateRow; // frase principal: el título de la medida si lo hay; si no, la de mayor puntuación
  existingCodes: string[]; // compromisos ya registrados a los que se parece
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
              e.original_url AS evidence_url, c.page_number, c.measure, c.duplicate_of_candidate,
              c.triage, c.triage_note, t.public_code AS triage_code, c.owner_note
         FROM candidates c
         JOIN parties p ON p.id = c.party_id
         LEFT JOIN evidences e ON e.id = c.evidence_id
         LEFT JOIN commitments d ON d.id = c.possible_duplicate_of
         LEFT JOIN commitments t ON t.id = c.triage_commitment
        WHERE c.status = ?1 ${pt ? 'AND c.party_id = ?2' : ''}
        ORDER BY c.evidence_id, c.page_number, c.measure, c.confidence DESC`,
    )
    .bind(...(pt ? [st, pt] : [st]))
    .all<CandidateRow>();
  return results;
}

const pdfPage = (url: string | null, page: number | null) => (url && page ? `${url.split('#')[0]}#page=${page}` : url);

/** Título de medida en mayúsculas (estilo de los programas): resume la promesa. */
const isTitle = (s: string) => {
  const letters = s.replace(/[^\p{L}]/gu, '');
  return letters.length >= 10 && letters.replace(/[^\p{Lu}]/gu, '').length / letters.length > 0.7;
};
const isCommitment = (r: CandidateRow) => r.proposed_kind !== 'intencion_politica';

/**
 * Agrupa las frases en MEDIDAS: todas las frases de una medida numerada van juntas; una frase suelta (introducción,
 * resumen) es un grupo propio; y dos grupos del mismo partido se unen si alguna de sus frases es la misma promesa repetida.
 */
export function groupCandidates(rows: CandidateRow[]): CandidateGroup[] {
  const baseKey = (r: CandidateRow) =>
    (r.measure ? `${r.evidence_id ?? 'sin-doc'}-p${r.page_number ?? 0}-m${r.measure}` : `${r.evidence_id ?? 'sin-doc'}-p${r.page_number ?? 0}-${r.id}`).replace(/[^a-z0-9-]/gi, '');
  const parent = new Map<string, string>();
  const find = (k: string): string => { const p = parent.get(k) ?? k; if (p === k) return k; const root = find(p); parent.set(k, root); return root; };
  const union = (a: string, b: string) => { const ra = find(a); const rb = find(b); if (ra !== rb) parent.set(rb < ra ? ra : rb, rb < ra ? rb : ra); };
  for (const r of rows) parent.set(baseKey(r), find(baseKey(r)));

  // Repeticiones entre medidas distintas del mismo partido: las calcula el script de carga con sameRepeatedPromise
  // (una sola vez) y las deja como enlace duplicate_of_candidate. Aquí solo se siguen los enlaces (rápido).
  const byId = new Map(rows.map((r) => [r.id, r]));
  for (const r of rows) {
    const p = r.duplicate_of_candidate ? byId.get(r.duplicate_of_candidate) : undefined;
    if (p && p.party_id === r.party_id) union(baseKey(r), baseKey(p));
  }

  const byRoot = new Map<string, CandidateRow[]>();
  for (const r of rows) {
    const k = find(baseKey(r));
    byRoot.set(k, [...(byRoot.get(k) ?? []), r]);
  }
  const groups: CandidateGroup[] = [];
  for (const [key, list] of byRoot) {
    // Orden: compromisos posibles primero (por página y puntuación); las intenciones al final.
    const items = [...list].sort(
      (a, b) => Number(!isCommitment(a)) - Number(!isCommitment(b)) || (a.page_number ?? 0) - (b.page_number ?? 0) || (b.confidence ?? 0) - (a.confidence ?? 0),
    );
    const best = [...items].sort((a, b) => (b.confidence ?? 0) - (a.confidence ?? 0))[0]!;
    const headline = items.find((r) => isCommitment(r) && isTitle(r.quote_text)) ?? items.find(isCommitment) ?? best;
    const pages = [...new Set(items.map((r) => r.page_number).filter((p): p is number => p !== null))].sort((a, b) => a - b);
    const measures = [...new Set(items.map((r) => r.measure).filter((m): m is string => m !== null))];
    groups.push({
      key,
      party: headline.party,
      partyId: headline.party_id,
      evidenceTitle: headline.evidence_title,
      pdfUrl: pdfPage(headline.evidence_url, headline.page_number),
      page: headline.page_number,
      pages,
      measure: headline.measure,
      measures,
      loose: measures.length === 0,
      merged: new Set(list.map(baseKey)).size > 1,
      headline,
      existingCodes: [...new Set(items.map((r) => r.duplicate_code).filter((c): c is string => !!c))],
      categoryId: best.category_id ?? items.find((r) => r.category_id)?.category_id ?? null,
      maxConfidence: best.confidence ?? 0,
      items,
    });
  }
  return groups;
}

/** Grupo (medida) que contiene un candidato concreto. */
export const groupOf = (groups: CandidateGroup[], candidateId: string) => groups.find((g) => g.items.some((r) => r.id === candidateId));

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

/** Medidas de un área: primero las numeradas (por puntuación); al final, frases sueltas de introducción o resumen. */
export function groupsForArea(groups: CandidateGroup[], area: string): CandidateGroup[] {
  return groups
    .filter((g) => (g.categoryId ?? 'sin-area') === area)
    .sort((a, b) => Number(a.loose) - Number(b.loose) || b.maxConfidence - a.maxConfidence || (a.page ?? 0) - (b.page ?? 0));
}

/** Resumen de la limpieza para la cabecera de la bandeja. */
export function cleanupSummary(groups: CandidateGroup[]) {
  const sentences = groups.reduce((n, g) => n + g.items.length, 0);
  return {
    sentences,
    measures: groups.filter((g) => !g.loose).length,
    loose: groups.filter((g) => g.loose).length,
    merged: groups.filter((g) => g.merged).length,
    existing: groups.filter((g) => g.existingCodes.length > 0).length,
  };
}

// ── Preselección del asistente (M-025 / M-026) ──
export type GroupTriage = 'criterio' | 'dudosa' | 'preparada' | 'registrada' | 'vaga' | 'sin_preseleccion';
export const TRIAGE_LABEL: Record<GroupTriage, string> = {
  criterio: 'Con tu criterio (pendientes del asistente)', dudosa: 'Dudosas (te necesitan)', preparada: 'Con ficha preparada', registrada: 'Ya registradas (un clic)',
  vaga: 'Vagas (propuesta: descartar)', sin_preseleccion: 'Sin preseleccionar',
};

/** Estado de una medida según la preselección: una sola frase dudosa basta para que la medida sea dudosa. */
export function groupTriage(g: CandidateGroup): GroupTriage {
  if (g.items.some((r) => r.owner_note)) return 'criterio';
  if (g.items.some((r) => r.triage === 'dudosa')) return 'dudosa';
  if (g.items.some((r) => r.triage === 'clara')) return 'preparada';
  if (g.items.length > 0 && g.items.every((r) => r.triage === 'vaga')) {
    if (g.items.some((r) => r.triage_code)) return 'preparada';
    return g.items.some((r) => r.duplicate_code) ? 'registrada' : 'vaga';
  }
  return 'sin_preseleccion';
}

/** Fichas preparadas a las que apunta una medida (sin repetir). */
export const preparedCodes = (g: CandidateGroup): string[] => [...new Set(g.items.map((r) => r.triage_code).filter((c): c is string => !!c))];

