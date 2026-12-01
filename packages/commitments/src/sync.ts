// Importa las fichas a la base de datos SIN aprobar ni publicar nada.
//  · Compromiso nuevo → se crea "en revisión" con sus declaraciones, partidos, evidencias e indicadores.
//  · Compromiso aún no aprobado → se actualiza a partir del archivo.
//  · Compromiso aprobado o publicado con cambios → NO se toca: requiere una corrección pública (se informa).
import { insertSql, sqlValue } from '@ag/indicators/sql';
import type { Db } from '@ag/indicators';
import { commitmentId, statementId } from './ids.ts';
import type { CommitmentFile, EvidenceFile } from './schema.ts';

export interface CommitmentSyncReport {
  evidencesCreated: string[];
  evidencesUpdated: string[];
  evidencesNeedCorrection: string[];
  created: string[];
  updated: string[];
  unchanged: string[];
  needCorrection: string[];
  errors: string[];
}

const ACTOR = 'system:importacion-datos';

function evidenceRow(e: EvidenceFile) {
  return {
    kind: e.tipo, title: e.titulo, author: e.autor, outlet_or_body: e.organismo_o_medio, published_date: e.fecha_publicacion,
    accessed_at: e.fecha_consulta, archived_copy_url: e.copia_archivada, is_primary_source: e.es_fuente_primaria ? 1 : 0, license_note: e.licencia,
  };
}

function commitmentRow(c: CommitmentFile) {
  return {
    origin: c.origen, normalized_text: c.texto_normalizado, category_id: c.categoria, commitment_type: c.tipo, objective: c.objetivo,
    deadline_date: c.plazo_fecha, deadline_text: c.plazo_texto, territorial_scope: c.ambito_territorial,
    competent_administration: c.administracion_competente, responsibility: c.responsabilidad, condition_text: c.condicion, legislature_id: c.legislatura,
  };
}

function statementRows(c: CommitmentFile) {
  return c.declaraciones.map((s) => ({
    id: statementId(c.codigo, s.id), commitment_id: commitmentId(c.codigo), party_id: s.partido, quote_text: s.cita, statement_kind: s.tipo,
    condition_text: s.condicion, statement_date: s.fecha, place: s.lugar, context: s.contexto, evidence_id: s.evidencia, page_number: s.pagina, page_end: s.pagina_fin ?? null,
    time_start_seconds: s.segundo_inicio, extracted_by: s.extraido_por, extraction_confidence: s.confianza, verification_status: s.verificacion,
    created_by: ACTOR,
  }));
}

const same = (a: Record<string, unknown>, b: Record<string, unknown>) =>
  Object.keys(a).every((k) => (a[k] ?? null) === (b[k] ?? null));

const updateSql = (table: string, id: string, row: Record<string, string | number | null>) =>
  `UPDATE ${table} SET ${Object.entries(row).map(([k, v]) => `${k} = ${sqlValue(v)}`).join(', ')}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ${sqlValue(id)};`;

export async function syncCommitments(db: Db, commitments: CommitmentFile[], evidences: EvidenceFile[]): Promise<CommitmentSyncReport> {
  const rep: CommitmentSyncReport = {
    evidencesCreated: [], evidencesUpdated: [], evidencesNeedCorrection: [], created: [], updated: [], unchanged: [], needCorrection: [], errors: [],
  };

  // Comprobaciones contra la base de datos (categorías, partidos, indicadores publicados).
  const cats = new Set((await db.query<{ id: string }>('SELECT id FROM categories')).map((r) => r.id));
  const parties = new Set((await db.query<{ id: string }>('SELECT id FROM parties')).map((r) => r.id));
  const inds = new Set((await db.query<{ id: string }>('SELECT id FROM indicators')).map((r) => r.id));
  for (const c of commitments) {
    if (!cats.has(c.categoria)) rep.errors.push(`${c.codigo}: categoría desconocida ${c.categoria}`);
    for (const p of c.partidos) if (!parties.has(p)) rep.errors.push(`${c.codigo}: partido desconocido ${p}`);
    for (const i of c.indicadores) if (!inds.has(i.id)) rep.errors.push(`${c.codigo}: indicador desconocido ${i.id}`);
  }
  if (rep.errors.length) return rep;

  const statements: string[] = [];

  // Evidencias
  const evDb = new Map((await db.query<Record<string, unknown> & { id: string; original_url: string; sha256: string | null; approved_at: string | null }>('SELECT * FROM evidences')).map((r) => [r.id, r]));
  for (const e of evidences) {
    const row = evidenceRow(e);
    const cur = evDb.get(e.id);
    if (!cur) {
      statements.push(insertSql('evidences', { id: e.id, original_url: e.url, sha256: e.sha256, created_by: ACTOR, ...row }));
      rep.evidencesCreated.push(e.id);
    } else if (cur.original_url !== e.url || (cur.sha256 && cur.sha256 !== e.sha256)) {
      rep.errors.push(`Evidencia ${e.id}: la URL o la huella no pueden cambiar; registre una evidencia nueva`);
    } else if (!same(row, cur) || (!cur.sha256 && e.sha256)) {
      if (cur.approved_at) rep.evidencesNeedCorrection.push(e.id);
      else {
        statements.push(updateSql('evidences', e.id, { ...row, sha256: e.sha256 }));
        rep.evidencesUpdated.push(e.id);
      }
    }
  }
  if (rep.errors.length) return rep;

  // Compromisos
  type CRow = Record<string, unknown> & { id: string; workflow_status: string };
  const cDb = new Map((await db.query<CRow>('SELECT * FROM commitments')).map((r) => [r.id, r]));
  const sDb = await db.query<Record<string, unknown> & { id: string; commitment_id: string }>('SELECT * FROM statements');

  for (const c of commitments) {
    const id = commitmentId(c.codigo);
    const row = commitmentRow(c);
    const sts = statementRows(c);
    const links = [
      ...c.partidos.map((p) => insertSql('commitment_parties', { commitment_id: id, party_id: p, role: 'autor' })),
      ...c.indicadores.map((i) => insertSql('commitment_indicators', { commitment_id: id, indicator_id: i.id, relation: i.relacion, note: i.nota })),
      ...[...new Set(c.declaraciones.map((s) => s.evidencia))].map((ev) => insertSql('commitment_evidences', { commitment_id: id, evidence_id: ev, role: 'acredita_promesa' })),
    ];
    const cur = cDb.get(id);
    if (!cur) {
      statements.push(
        insertSql('commitments', { id, public_code: c.codigo, ...row, workflow_status: 'en_revision', created_by: ACTOR, updated_by: ACTOR }),
        ...links,
        ...sts.map((s) => insertSql('statements', s)),
        insertSql('audit_log', { actor: ACTOR, action: 'importar', entity: 'commitments', entity_id: id, note: 'Creado en revisión desde data/compromisos' }),
      );
      rep.created.push(c.codigo);
      continue;
    }
    const curSts = sDb.filter((s) => s.commitment_id === id);
    const unchanged = same(row, cur) && curSts.length === sts.length && sts.every((s) => {
      const x = curSts.find((y) => y.id === s.id);
      return x !== undefined && same(s as unknown as Record<string, unknown>, x);
    });
    if (unchanged) {
      rep.unchanged.push(c.codigo);
      continue;
    }
    if (cur.workflow_status === 'aprobado' || cur.workflow_status === 'publicado') {
      rep.needCorrection.push(c.codigo);
      continue;
    }
    // Aún en revisión: se rehace desde el archivo (nada estaba aprobado).
    statements.push(
      `DELETE FROM statements WHERE commitment_id = ${sqlValue(id)};`,
      `DELETE FROM commitment_parties WHERE commitment_id = ${sqlValue(id)};`,
      `DELETE FROM commitment_indicators WHERE commitment_id = ${sqlValue(id)};`,
      `DELETE FROM commitment_evidences WHERE commitment_id = ${sqlValue(id)};`,
      updateSql('commitments', id, { ...row, updated_by: ACTOR }),
      ...links,
      ...sts.map((s) => insertSql('statements', s)),
      insertSql('audit_log', { actor: ACTOR, action: 'actualizar', entity: 'commitments', entity_id: id, note: 'Actualizado en revisión desde data/compromisos' }),
    );
    rep.updated.push(c.codigo);
  }
  await db.exec(statements);
  return rep;
}

/**
 * Aprobación humana de un compromiso: aprueba sus evidencias y declaraciones, lo pasa a "aprobado"
 * y, si se indica, lo publica. Todo queda en el registro de auditoría.
 */
export function approveCommitmentSql(codigo: string, userId: string, publish: boolean, note: string): string[] {
  const id = sqlValue(commitmentId(codigo));
  const u = sqlValue(userId);
  const now = `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`;
  const out = [
    `UPDATE evidences SET approved_by = ${u}, approved_at = ${now} WHERE approved_at IS NULL AND id IN (SELECT evidence_id FROM statements WHERE commitment_id = ${id});`,
    `UPDATE statements SET approved_by = ${u}, approved_at = ${now} WHERE approved_at IS NULL AND commitment_id = ${id};`,
    `UPDATE commitments SET workflow_status = 'aprobado', approved_by = ${u}, approved_at = ${now}, updated_by = ${u} WHERE id = ${id} AND workflow_status = 'en_revision';`,
    insertSql('audit_log', { actor: userId, action: 'aprobar', entity: 'commitments', entity_id: commitmentId(codigo), note }),
  ];
  if (publish) {
    out.push(
      `UPDATE commitments SET workflow_status = 'publicado', published_at = ${now}, updated_by = ${u} WHERE id = ${id} AND workflow_status = 'aprobado';`,
      insertSql('audit_log', { actor: userId, action: 'publicar', entity: 'commitments', entity_id: commitmentId(codigo), note }),
    );
  }
  return out;
}
