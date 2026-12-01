// Lotes de fichas preparadas (decisión M-025): el asistente prepara las fichas de las promesas claras en data/ y llegan
// «en revisión»; el propietario (editor o administrador) las revisa por encima y publica un área entera con un botón.
// Cada ficha se aprueba y publica en su propia operación (con su metodología y el cierre de sus frases candidatas),
// así un error en una no bloquea las demás. La base de datos sigue imponiendo todas sus reglas.
import { approveCommitmentSql, approveMethodologySql } from '@ag/commitments/approvals';
import { sqlValue } from '@ag/indicators/sql';

export interface BatchItem {
  public_code: string;
  normalized_text: string;
  parties: string;
  pending_methodology: number | null; // versión pendiente de aprobar (null = ninguna)
  approved_methodology: number; // 1 si ya hay una metodología vigente aprobada
  candidates: number; // frases candidatas preseleccionadas hacia esta ficha
}

export interface Batch {
  categoryId: string;
  categoryName: string;
  items: BatchItem[];
}

/** Fichas en revisión agrupadas por área, en el orden de las áreas de la web. */
export async function loadBatches(db: D1Database): Promise<Batch[]> {
  const { results } = await db
    .prepare(
      `SELECT c.public_code, c.normalized_text, c.category_id, cat.name AS category_name, cat.position,
              (SELECT group_concat(p.acronym, ', ') FROM commitment_parties cp JOIN parties p ON p.id = cp.party_id WHERE cp.commitment_id = c.id) AS parties,
              (SELECT MAX(m.version) FROM methodologies m WHERE m.commitment_id = c.id
                  AND NOT EXISTS (SELECT 1 FROM methodology_approvals a WHERE a.methodology_id = m.id)) AS pending_methodology,
              (SELECT COUNT(*) FROM methodologies m WHERE m.commitment_id = c.id AND m.superseded_by IS NULL
                  AND EXISTS (SELECT 1 FROM methodology_approvals a WHERE a.methodology_id = m.id)) AS approved_methodology,
              (SELECT COUNT(*) FROM candidates k WHERE k.triage_commitment = c.id AND k.status = 'pendiente') AS candidates
         FROM commitments c JOIN categories cat ON cat.id = c.category_id
        WHERE c.workflow_status = 'en_revision'
        ORDER BY cat.position, c.public_code`,
    )
    .all<BatchItem & { category_id: string; category_name: string; position: number }>();
  const out: Batch[] = [];
  for (const r of results) {
    let b = out.find((x) => x.categoryId === r.category_id);
    if (!b) out.push((b = { categoryId: r.category_id, categoryName: r.category_name, items: [] }));
    b.items.push({
      public_code: r.public_code, normalized_text: r.normalized_text, parties: r.parties, pending_methodology: r.pending_methodology,
      approved_methodology: r.approved_methodology, candidates: r.candidates,
    });
  }
  return out;
}

/** Todo lo que se ejecuta para publicar UNA ficha del lote (una sola operación). */
export function publishBatchItemSql(code: string, pendingMethodology: number | null, userId: string, note: string): string[] {
  const id = sqlValue(code.toLowerCase());
  const u = sqlValue(userId);
  const now = `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`;
  return [
    ...(pendingMethodology ? approveMethodologySql(code, pendingMethodology, userId, note) : []),
    ...approveCommitmentSql(code, userId, true, note),
    // Las frases candidatas que recogía la ficha quedan revisadas a nombre de quien publica.
    `UPDATE candidates SET status = 'aceptado', reviewed_by = ${u}, reviewed_at = ${now}, review_note = ${sqlValue(`Incluida en ${code} (lote publicado)`)}
       WHERE triage_commitment = ${id} AND triage = 'clara' AND status = 'pendiente';`,
    `UPDATE candidates SET status = 'duplicado', possible_duplicate_of = ${id}, reviewed_by = ${u}, reviewed_at = ${now},
            review_note = ${sqlValue(`Declaración relacionada (contexto) de ${code}`)}
       WHERE triage_commitment = ${id} AND triage = 'vaga' AND status = 'pendiente';`,
  ];
}

// ── Publicación delegada (M-028): fichas publicadas por el asistente con autorización, pendientes de revisión humana ──
export interface PendingGroup { categoryId: string; categoryName: string; items: { public_code: string; normalized_text: string; parties: string }[] }

export async function loadPendingReview(db: D1Database): Promise<PendingGroup[]> {
  const { results } = await db
    .prepare(
      `SELECT c.public_code, c.normalized_text, c.category_id, cat.name AS category_name,
              (SELECT group_concat(p.acronym, ', ') FROM commitment_parties cp JOIN parties p ON p.id = cp.party_id WHERE cp.commitment_id = c.id) AS parties
         FROM v_pending_review v JOIN commitments c ON c.id = v.commitment_id JOIN categories cat ON cat.id = c.category_id
        ORDER BY cat.position, c.public_code`,
    )
    .all<{ public_code: string; normalized_text: string; category_id: string; category_name: string; parties: string }>();
  const out: PendingGroup[] = [];
  for (const r of results) {
    let g = out.find((x) => x.categoryId === r.category_id);
    if (!g) out.push((g = { categoryId: r.category_id, categoryName: r.category_name, items: [] }));
    g.items.push({ public_code: r.public_code, normalized_text: r.normalized_text, parties: r.parties });
  }
  return out;
}
