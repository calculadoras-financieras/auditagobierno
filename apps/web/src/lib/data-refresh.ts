// Registro de actualización de los datos: lectura de la base de datos. Las reglas y umbrales están en @ag/core (refresh.ts),
// compartidos con el parte diario.
import { REFRESH_SQL, type RefreshRow } from '@ag/core/refresh';

export * from '@ag/core/refresh';

export async function loadRefreshStatus(db: D1Database): Promise<RefreshRow[]> {
  const { results } = await db.prepare(REFRESH_SQL).all<RefreshRow>();
  return results;
}

/** Última ejecución terminada de cualquier consulta de indicadores (la hace la tarea automática diaria o una manual). */
export async function lastIndicatorRun(db: D1Database): Promise<string | null> {
  const r = await db.prepare(`SELECT MAX(finished_at) AS t FROM fetch_runs WHERE job LIKE 'indicator:%' AND finished_at IS NOT NULL`).first<{ t: string | null }>();
  return r?.t ?? null;
}
