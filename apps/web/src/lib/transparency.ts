// Consultas de las páginas de transparencia (solo vistas públicas).

export interface PublicSource {
  id: string; name: string; entity: string; party_acronym: string | null; source_type: string; url: string; access_method: string;
  frequency: string; last_checked_at: string | null; last_result: string | null; consecutive_errors: number; coverage_from: string | null;
  access_conditions: string | null;
}

export async function listSources(db: D1Database): Promise<PublicSource[]> {
  const { results } = await db.prepare('SELECT * FROM v_public_sources ORDER BY source_type, name').all<PublicSource>();
  return results;
}

export interface PublicCorrection {
  id: string; entity: string; entity_id: string; corrected_at: string; what_was: string; what_is: string; reason: string; public_code: string | null;
}

export async function listCorrections(db: D1Database): Promise<PublicCorrection[]> {
  const { results } = await db.prepare('SELECT * FROM v_public_corrections ORDER BY corrected_at DESC').all<PublicCorrection>();
  return results;
}

export const SOURCE_TYPE_LABEL: Record<string, string> = {
  estadistica: 'Estadística oficial', boletin_oficial: 'Boletín oficial', programa_electoral: 'Programa electoral', web_oficial: 'Web oficial',
};
export const METHOD_LABEL: Record<string, string> = { api: 'API oficial', descarga: 'Descarga del documento', manual: 'Consulta manual' };
export const RESULT_LABEL: Record<string, string> = { ok: 'Correcta', sin_cambios: 'Sin cambios', error: 'Error', bloqueado: 'Acceso bloqueado o limitado' };
