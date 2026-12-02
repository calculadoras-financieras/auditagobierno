// Catálogo de fuentes vigiladas (Módulo 3 del encargo). Se sincroniza con la tabla `sources` y cada tarea
// automática anota cuándo la consultó, con qué resultado y cuántos errores seguidos lleva.
import { insertSql, sqlValue } from './sql.ts';
import type { Db } from './db.ts';

export interface SourceEntry {
  id: string;
  name: string;
  entity: string;
  partyId: string | null;
  type: 'programa_electoral' | 'estadistica' | 'boletin_oficial' | 'web_oficial';
  url: string;
  method: 'api' | 'descarga' | 'manual';
  frequency: 'diaria' | 'semanal' | 'mensual' | 'manual';
  coverageFrom: string | null;
  accessConditions: string;
  robotsAllowed: boolean | null;
}

const REUSE = 'Reutilización de datos públicos citando la fuente, según el aviso legal del organismo (revisión legal completa pendiente antes del lanzamiento).';

export const SOURCES: SourceEntry[] = [
  { id: 'src-ine-api', name: 'API de series temporales del INE (Tempus3)', entity: 'Instituto Nacional de Estadística', partyId: null, type: 'estadistica',
    url: 'https://servicios.ine.es/wstempus/js/ES/', method: 'api', frequency: 'diaria', coverageFrom: '2018-01-01', accessConditions: REUSE, robotsAllowed: null },
  { id: 'src-eurostat-api', name: 'API de difusión de Eurostat (JSON-stat)', entity: 'Eurostat (Comisión Europea)', partyId: null, type: 'estadistica',
    url: 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/', method: 'api', frequency: 'diaria', coverageFrom: '2018-01-01', accessConditions: REUSE, robotsAllowed: null },
  { id: 'src-boe-sumario', name: 'Sumario diario del BOE (API de datos abiertos)', entity: 'Agencia Estatal Boletín Oficial del Estado', partyId: null, type: 'boletin_oficial',
    url: 'https://www.boe.es/datosabiertos/api/boe/sumario/', method: 'api', frequency: 'diaria', coverageFrom: null, accessConditions: REUSE, robotsAllowed: null },
  { id: 'src-boe-legislacion', name: 'Legislación consolidada del BOE (API de datos abiertos)', entity: 'Agencia Estatal Boletín Oficial del Estado', partyId: null, type: 'boletin_oficial',
    url: 'https://www.boe.es/datosabiertos/api/legislacion-consolidada/', method: 'api', frequency: 'mensual', coverageFrom: null, accessConditions: REUSE, robotsAllowed: null },
  { id: 'src-moncloa-referencias', name: 'Referencias del Consejo de Ministros (La Moncloa)', entity: 'Presidencia del Gobierno', partyId: null, type: 'web_oficial',
    url: 'https://www.lamoncloa.gob.es/consejodeministros/referencias/Paginas/index.aspx', method: 'descarga', frequency: 'diaria', coverageFrom: '2026-12-01',
    accessConditions: REUSE + ' Se leen solo los títulos del sumario y el enlace; robots.txt del sitio no prohíbe nada (02-12-2026).', robotsAllowed: true },
  { id: 'src-pp-programa-2026', name: 'Programa electoral del PP para las elecciones generales de 2026', entity: 'Partido Popular', partyId: 'pp', type: 'programa_electoral',
    url: 'https://www.pp.es/wp-content/uploads/2026/11/LA-RECONSTRUCCION-NACIONAL.pdf', method: 'descarga', frequency: 'mensual', coverageFrom: '2026-11-10',
    accessConditions: 'Obra protegida: solo citas breves con fines de análisis (art. 32 LPI) y enlace al original. robots.txt del sitio permite el acceso.', robotsAllowed: true },
  { id: 'src-vox-programa-2026', name: 'Programa electoral de VOX para las elecciones generales de 2026', entity: 'VOX', partyId: 'vox', type: 'programa_electoral',
    url: 'https://votasentidocomun.es/general/files/programa-elecct-vox.pdf', method: 'descarga', frequency: 'mensual', coverageFrom: '2026-11-12',
    accessConditions: 'Obra protegida: solo citas breves con fines de análisis (art. 32 LPI) y enlace al original. robots.txt del sitio permite el acceso.', robotsAllowed: true },
];

function row(s: SourceEntry) {
  return {
    name: s.name, entity: s.entity, party_id: s.partyId, source_type: s.type, url: s.url, access_method: s.method, frequency: s.frequency,
    coverage_from: s.coverageFrom, access_conditions: s.accessConditions, robots_allowed: s.robotsAllowed === null ? null : s.robotsAllowed ? 1 : 0,
  };
}

/** Crea o actualiza el catálogo de fuentes (no toca las columnas de última comprobación). */
export async function syncSources(db: Db, catalog: SourceEntry[] = SOURCES): Promise<number> {
  const existing = new Set((await db.query<{ id: string }>('SELECT id FROM sources')).map((r) => r.id));
  const st = catalog.map((s) => existing.has(s.id)
    ? `UPDATE sources SET ${Object.entries(row(s)).map(([k, v]) => `${k} = ${sqlValue(v)}`).join(', ')}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ${sqlValue(s.id)};`
    : insertSql('sources', { id: s.id, ...row(s) }));
  await db.exec(st);
  return catalog.length;
}

/** Anota el resultado de una comprobación de una fuente. */
export function markSourceSql(id: string, result: 'ok' | 'sin_cambios' | 'error' | 'bloqueado', error: string | null = null): string {
  return `UPDATE sources SET last_checked_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), last_result = ${sqlValue(result)}, last_error = ${sqlValue(error ? error.slice(0, 1000) : null)}, consecutive_errors = CASE WHEN ${sqlValue(result)} IN ('error', 'bloqueado') THEN consecutive_errors + 1 ELSE 0 END, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ${sqlValue(id)};`;
}
