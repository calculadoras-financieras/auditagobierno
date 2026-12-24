// Consultas del panel privado (lectura). Aquí sí se leen las tablas completas: el panel ve también lo no publicado.

export async function dashboard(db: D1Database) {
  const [c, m, i, a, e, j, k, b, w] = await db.batch([
    db.prepare(`SELECT workflow_status AS k, COUNT(*) AS n FROM commitments GROUP BY workflow_status`),
    db.prepare(`SELECT (SELECT COUNT(*) FROM methodologies m WHERE NOT EXISTS (SELECT 1 FROM methodology_approvals a WHERE a.methodology_id = m.id)) AS pendientes,
                       (SELECT COUNT(*) FROM v_public_methodologies) AS vigentes`),
    db.prepare(`SELECT (SELECT COUNT(*) FROM indicators WHERE approved_at IS NULL) AS pendientes, (SELECT COUNT(*) FROM indicators WHERE published_at IS NOT NULL) AS publicados`),
    db.prepare(`SELECT (SELECT COUNT(*) FROM boe_alerts WHERE status = 'pendiente') + (SELECT COUNT(*) FROM cm_alerts WHERE status = 'pendiente') AS n`),
    db.prepare(`SELECT COUNT(*) AS n FROM fetch_runs WHERE status = 'error' AND started_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days')`),
    db.prepare(`SELECT f.job, f.started_at, f.status, f.error FROM fetch_runs f WHERE f.started_at = (SELECT MAX(started_at) FROM fetch_runs g WHERE g.job = f.job) ORDER BY f.job`),
    db.prepare(`SELECT COUNT(*) AS n FROM candidates WHERE status = 'pendiente'`),
    db.prepare(`SELECT COUNT(*) AS n FROM suggestions WHERE status IN ('nueva', 'en_revision')`),
    db.prepare(`SELECT COUNT(*) AS n FROM news_items WHERE status = 'pendiente'`),
  ]);
  const byStatus = Object.fromEntries(((c?.results ?? []) as { k: string; n: number }[]).map((r) => [r.k, r.n]));
  return {
    commitments: byStatus as Record<string, number>,
    methodologies: (m?.results?.[0] ?? { pendientes: 0, vigentes: 0 }) as { pendientes: number; vigentes: number },
    indicators: (i?.results?.[0] ?? { pendientes: 0, publicados: 0 }) as { pendientes: number; publicados: number },
    alerts: ((a?.results?.[0] as { n: number } | undefined)?.n ?? 0),
    errors7d: ((e?.results?.[0] as { n: number } | undefined)?.n ?? 0),
    candidates: ((k?.results?.[0] as { n: number } | undefined)?.n ?? 0),
    suggestions: ((b?.results?.[0] as { n: number } | undefined)?.n ?? 0),
    news: ((w?.results?.[0] as { n: number } | undefined)?.n ?? 0),
    jobs: (j?.results ?? []) as { job: string; started_at: string; status: string; error: string | null }[],
  };
}

export async function adminCommitments(db: D1Database, workflow?: string) {
  const ok = workflow && /^[a-z_]{3,20}$/.test(workflow);
  const { results } = await db
    .prepare(`SELECT c.public_code, c.normalized_text, c.workflow_status, c.evaluation_status, c.category_id,
                     (SELECT group_concat(p.acronym, ', ') FROM commitment_parties cp JOIN parties p ON p.id = cp.party_id WHERE cp.commitment_id = c.id) AS parties,
                     (SELECT COUNT(*) FROM methodologies m WHERE m.commitment_id = c.id AND m.superseded_by IS NULL
                        AND EXISTS (SELECT 1 FROM methodology_approvals a WHERE a.methodology_id = m.id)) AS metodologia_aprobada
                FROM commitments c ${ok ? 'WHERE c.workflow_status = ?' : ''} ORDER BY c.public_code`)
    .bind(...(ok ? [workflow] : []))
    .all<{ public_code: string; normalized_text: string; workflow_status: string; evaluation_status: string; category_id: string; parties: string; metodologia_aprobada: number }>();
  return results;
}

export async function adminCommitment(db: D1Database, code: string) {
  const c = await db.prepare(`SELECT * FROM commitments WHERE public_code = ?`).bind(code).first<Record<string, string | null>>();
  if (!c) return null;
  const [st, ms, hist] = await db.batch([
    db.prepare(`SELECT s.id, p.acronym, s.quote_text, s.statement_kind, s.page_number, s.page_end, s.time_start_seconds, s.context, s.verification_status, s.extracted_by, s.approved_at,
                       e.id AS ev_id, e.title AS ev_title, e.original_url AS ev_url, e.approved_at AS ev_approved, e.link_status
                  FROM statements s JOIN parties p ON p.id = s.party_id LEFT JOIN evidences e ON e.id = s.evidence_id WHERE s.commitment_id = ? ORDER BY s.id`).bind(c['id']),
    db.prepare(`SELECT m.id, m.version, m.description_plain, m.superseded_by, a.approved_at, a.approved_by FROM methodologies m
                  LEFT JOIN methodology_approvals a ON a.methodology_id = m.id WHERE m.commitment_id = ? ORDER BY m.version`).bind(c['id']),
    db.prepare(`SELECT at, actor, action, note FROM audit_log WHERE (entity = 'commitments' AND entity_id = ?1) OR (entity = 'statements' AND entity_id LIKE ?1 || '--%') ORDER BY id DESC LIMIT 30`).bind(c['id']),
  ]);
  return {
    commitment: c,
    statements: (st?.results ?? []) as Record<string, string | number | null>[],
    methodologies: (ms?.results ?? []) as Record<string, string | number | null>[],
    history: (hist?.results ?? []) as { at: string; actor: string; action: string; note: string | null }[],
  };
}

export async function pendingMethodologies(db: D1Database) {
  const { results } = await db.prepare(`
    SELECT c.public_code, c.normalized_text, m.version, m.commitment_type, m.description_plain, m.created_at
      FROM methodologies m JOIN commitments c ON c.id = m.commitment_id
     WHERE NOT EXISTS (SELECT 1 FROM methodology_approvals a WHERE a.methodology_id = m.id) ORDER BY c.public_code`).all();
  return results as { public_code: string; normalized_text: string; version: number; commitment_type: string; description_plain: string; created_at: string }[];
}

export async function adminIndicators(db: D1Database) {
  const { results } = await db.prepare(`
    SELECT i.id, i.name, i.organism, i.periodicity, i.approved_at, i.published_at, i.active,
           (SELECT COUNT(*) FROM observations o WHERE o.indicator_id = i.id) AS obs,
           (SELECT MAX(captured_at) FROM observations o WHERE o.indicator_id = i.id) AS last_capture
      FROM indicators i ORDER BY i.name`).all();
  return results as { id: string; name: string; organism: string; periodicity: string; approved_at: string | null; published_at: string | null; active: number; obs: number; last_capture: string | null }[];
}

export async function boeAlerts(db: D1Database, status: string) {
  const s = ['pendiente', 'revisada', 'descartada'].includes(status) ? status : 'pendiente';
  const { results } = await db.prepare(`
    SELECT a.*, c.public_code FROM boe_alerts a LEFT JOIN commitments c ON c.id = a.commitment_id WHERE a.status = ? ORDER BY a.detected_at DESC LIMIT 200`).bind(s).all();
  return results as Record<string, string | null>[];
}

/** Alertas de las referencias del Consejo de Ministros (0023), por estado. */
export async function cmAlerts(db: D1Database, status: string) {
  const s = ['pendiente', 'revisada', 'descartada'].includes(status) ? status : 'pendiente';
  const { results } = await db.prepare(`
    SELECT a.*, c.public_code FROM cm_alerts a LEFT JOIN commitments c ON c.id = a.commitment_id WHERE a.status = ? ORDER BY a.cm_date DESC, a.detected_at DESC LIMIT 200`).bind(s).all();
  return results as Record<string, string | null>[];
}

export async function recentRuns(db: D1Database) {
  const { results } = await db.prepare(`SELECT job, started_at, finished_at, status, records_read, records_written, error FROM fetch_runs ORDER BY started_at DESC LIMIT 60`).all();
  return results as Record<string, string | number | null>[];
}

export async function auditLog(db: D1Database) {
  const { results } = await db.prepare(`SELECT l.at, l.actor, u.name AS actor_name, l.action, l.entity, l.entity_id, l.note FROM audit_log l LEFT JOIN users u ON u.id = l.actor ORDER BY l.id DESC LIMIT 200`).all();
  return results as Record<string, string | null>[];
}

export async function users(db: D1Database) {
  const { results } = await db.prepare(`SELECT id, email, name, role, active, created_at FROM users ORDER BY created_at`).all();
  return results as { id: string; email: string; name: string; role: string; active: number; created_at: string }[];
}

export async function settings(db: D1Database) {
  const { results } = await db.prepare(`SELECT key, value, description, updated_at FROM settings ORDER BY key`).all();
  return results as { key: string; value: string; description: string; updated_at: string }[];
}

export const WORKFLOW_LABEL: Record<string, string> = {
  candidato: 'Candidato', en_revision: 'En revisión', aprobado: 'Aprobado', publicado: 'Publicado', rechazado: 'Rechazado', archivado: 'Archivado',
};
export const fmt = (iso: string | null | undefined) => (iso ? iso.replace('T', ' ').slice(0, 16) : '—');

export interface AdminNews { id: string; section: string; news_date: string; headline: string; source_name: string; source_url: string; source_kind: string; original_title: string | null; public_code: string | null; detected_by: string; status: string; approved_at: string | null; decision_note: string | null }
export async function adminNews(db: D1Database, status: string): Promise<AdminNews[]> {
  const { results } = await db
    .prepare(`SELECT n.*, c.public_code FROM news_items n LEFT JOIN commitments c ON c.id = n.commitment_id WHERE n.status = ? ORDER BY n.news_date DESC, n.created_at DESC LIMIT 60`)
    .bind(status)
    .all<AdminNews>();
  return results;
}
