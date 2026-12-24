// Datos comunes de la vista principal (portada, partidos, temas, imágenes): una sola carga, guardada un minuto en memoria
// para no repetir consultas grandes en cada visita (cupo gratuito de la base de datos).
import { listCommitments, type CommitmentListItem } from './commitments.ts';
import { legislatureClock, loadLegislatureEvents, todayMadrid, type Clock, type Objetivo, type Plazo } from './legislature.ts';
import { memo } from './memo.ts';
import { commitmentIndicatorLinks, loadIndicatorSparks, type SparkInfo } from './panels.ts';

const TTL = import.meta.env?.DEV ? 0 : 60_000;
export const cachedCommitments = (db: D1Database): Promise<CommitmentListItem[]> => memo('commitments', TTL, () => listCommitments(db, {}));
export const cachedSparks = (db: D1Database): Promise<Map<string, SparkInfo>> => memo('sparks', TTL, () => loadIndicatorSparks(db));
export const cachedLinks = (db: D1Database): Promise<Map<string, string>> => memo('links', TTL, () => commitmentIndicatorLinks(db));

export async function loadClock(db: D1Database, today = todayMadrid()): Promise<Clock | null> {
  return legislatureClock(await memo('events', TTL, () => loadLegislatureEvents(db)), today);
}
/** ¿Hay Gobierno (toma de posesión ocurrida)? Antes de ese día nada se le puede atribuir. */
export const isGoverning = (clock: Clock | null) => !!clock?.inauguration;

export const partiesOf = (c: { parties: string | null }) => (c.parties ?? '').split(',').map((p) => p.trim()).filter(Boolean);
/** Páginas de partido: la dirección usa las siglas en minúsculas. */
export const partySlug = (acronym: string) => acronym.toLowerCase();
export function partyBySlug(items: CommitmentListItem[], slug: string): string | null {
  return partyNames(items).find((p) => partySlug(p) === slug) ?? null;
}
export function partyNames(items: { parties: string }[]): string[] {
  const n = new Map<string, number>();
  for (const i of items) for (const p of partiesOf(i)) n.set(p, (n.get(p) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([p]) => p);
}
export const ofParty = <T extends { parties: string }>(items: T[], party: string) => items.filter((i) => partiesOf(i).includes(party));

export interface DatedPromise { code: string; text: string; parties: string; category: string; status: string; plazo: Plazo | null; objetivo: Objetivo | null }
/** Promesas que fijan una fecha o una cifra comprobable en su metodología aprobada (criterio objetivo, sin selección a mano). */
export async function loadDatedPromises(db: D1Database, items: CommitmentListItem[]): Promise<DatedPromise[]> {
  const rows = await memo('dated', TTL, async () => (await db
    .prepare(`SELECT m.commitment_id AS id, m.version, m.formula_json FROM v_public_methodologies m
               WHERE m.formula_json LIKE '%"plazos"%' OR m.formula_json LIKE '%"objetivo":%' ORDER BY m.commitment_id, m.version`)
    .all<{ id: string; version: number; formula_json: string }>()).results);
  const latest = new Map(rows.map((r) => [r.id, r.formula_json]));
  const out: DatedPromise[] = [];
  for (const c of items) {
    const j = latest.get(c.id);
    if (!j) continue;
    try {
      const f = JSON.parse(j) as { plazos?: Plazo[]; objetivo?: Objetivo };
      if (f.plazos?.[0] || f.objetivo) out.push({ code: c.public_code, text: c.normalized_text, parties: c.parties, category: c.category_id, status: c.evaluation_status, plazo: f.plazos?.[0] ?? null, objetivo: f.objetivo ?? null });
    } catch { /* ficha con metodología ilegible: no se muestra aquí */ }
  }
  const order = (d: DatedPromise) => (d.plazo ? ('dias' in d.plazo ? d.plazo.dias : 'meses' in d.plazo ? d.plazo.meses * 30 : 10_000 + Number(d.plazo.fecha.slice(0, 4))) : 5_000);
  return out.sort((a, b) => order(a) - order(b) || a.code.localeCompare(b.code));
}

/** Datos de la portada: uno o dos por cada gran preocupación. Lista fija y pública (docs/14-identidad-visual.md). */
export const KEY_INDICATORS = [
  'eurostat-precio-vivienda-variacion-anual', 'ine-ipc-variacion-anual', 'eurostat-tasa-paro-mensual',
  'sanidad-lista-espera-quirurgica', 'ine-salario-medio-mensual', 'eurostat-deuda-publica-pib',
];

/** Nombre corto del dato para la vista principal; la ficha conserva el nombre completo del organismo. */
export const SHORT_NAME: Record<string, string> = {
  'eurostat-precio-vivienda-variacion-anual': 'Subida del precio de la vivienda',
  'ine-ipc-variacion-anual': 'Subida de los precios (IPC)',
  'eurostat-tasa-paro-mensual': 'Paro',
  'sanidad-lista-espera-quirurgica': 'Personas esperando una operación',
  'ine-salario-medio-mensual': 'Salario medio al mes',
  'eurostat-deuda-publica-pib': 'Deuda pública',
};
