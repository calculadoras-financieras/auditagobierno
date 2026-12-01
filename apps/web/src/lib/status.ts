// Estado de la auditoría leído de la base de datos (solo vistas públicas).
// Nunca devuelve cifras de relleno: si no hay datos, las listas están vacías y la web muestra un estado vacío.

export interface PartyCount {
  party_id: string;
  acronym: string;
  evaluation_status: string;
  total: number;
}

export interface AuditStatus {
  database: 'ok' | 'error';
  commitmentsPublished: number;
  countsByParty: PartyCount[];
  indicatorsPublished: number;
  categories: { id: string; name: string }[];
  lastObservationCapturedAt: string | null;
  lastSourceCheckAt: string | null;
}

export async function getAuditStatus(db: D1Database): Promise<AuditStatus> {
  try {
    const [commitments, counts, indicators, categories, lastObs, lastSource] = await db.batch([
      db.prepare('SELECT COUNT(*) AS n FROM v_public_commitments'),
      db.prepare('SELECT party_id, acronym, evaluation_status, total FROM v_public_counts_by_party ORDER BY acronym'),
      db.prepare('SELECT COUNT(*) AS n FROM v_public_indicators'),
      db.prepare('SELECT id, name FROM categories ORDER BY position'),
      db.prepare('SELECT MAX(captured_at) AS at FROM observations'),
      db.prepare('SELECT MAX(last_checked_at) AS at FROM v_public_sources'),
    ]);
    return {
      database: 'ok',
      commitmentsPublished: (commitments?.results[0] as { n: number } | undefined)?.n ?? 0,
      countsByParty: (counts?.results ?? []) as PartyCount[],
      indicatorsPublished: (indicators?.results[0] as { n: number } | undefined)?.n ?? 0,
      categories: (categories?.results ?? []) as { id: string; name: string }[],
      lastObservationCapturedAt: (lastObs?.results[0] as { at: string | null } | undefined)?.at ?? null,
      lastSourceCheckAt: (lastSource?.results[0] as { at: string | null } | undefined)?.at ?? null,
    };
  } catch (err) {
    console.error('getAuditStatus', err);
    return {
      database: 'error',
      commitmentsPublished: 0,
      countsByParty: [],
      indicatorsPublished: 0,
      categories: [],
      lastObservationCapturedAt: null,
      lastSourceCheckAt: null,
    };
  }
}
