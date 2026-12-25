// El parte diario (docs/18-agentes.md): qué hay NUEVO que mirar, sin IA y sin escribir en la base de datos.
// Regla principal: si algo no se puede leer, se dice y el estado nunca es OK.
import { assessRefresh, isDataProblem, REFRESH_SQL, SCHEDULER_ALERT_HOURS, STATE_LABEL, type RefreshRow } from '@ag/core/refresh';
import { DEADLINES_SQL, expiredDeadlines, INAUGURATION_SQL, PENDING_FROM, type DeadlineRow } from './pending.ts';

/** Quién firma las evaluaciones que prepara el agente: ya pasaron por el verificador y no vuelven a despertar a nadie. */
export const ANALYST_SIGNATURE = 'audit-rp-analista';

// ── Tareas programadas de GitHub ──
export interface WorkflowSpec { file: string; name: string; maxHours: number; maxFails: number }
/** Diarias: un fallo aislado es informativo. La mensual avisa al primer fallo, porque no se repite hasta un mes después. */
export const WORKFLOWS: WorkflowSpec[] = [
  { file: 'datos-diarios.yml', name: 'Datos diarios', maxHours: SCHEDULER_ALERT_HOURS, maxFails: 2 },
  { file: 'copia-seguridad.yml', name: 'Copia de seguridad', maxHours: SCHEDULER_ALERT_HOURS, maxFails: 2 },
  { file: 'comprobaciones-mensuales.yml', name: 'Comprobaciones mensuales', maxHours: 35 * 24, maxFails: 1 },
];
export interface WorkflowRun { status: string; conclusion: string | null; createdAt: string; url: string }

// ── Resultado ──
export type Block = 'github' | 'estadisticas' | 'boe' | 'consejo' | 'noticias' | 'evaluaciones' | 'plazos';
export const BLOCK_LABEL: Record<Block, string> = {
  github: 'Tareas de GitHub', estadisticas: 'Estadísticas', boe: 'Alertas del BOE', consejo: 'Alertas del Consejo de Ministros',
  noticias: 'Noticias dudosas', evaluaciones: 'Evaluaciones pendientes', plazos: 'Plazos vencidos',
};
export interface ParteItem {
  /** Identificador estable: mientras no cambie, lo ya contado no vuelve a avisar. */
  key: string;
  block: Block;
  line: string;
  /** Texto para buscar promesas parecidas (solo alertas). */
  search?: { text: string; code: string | null };
  /** No avisa aunque sea nuevo (lo preparó el propio agente). */
  quiet?: boolean;
}
export interface ParteReading {
  items: ParteItem[];
  /** Cosas que conviene saber pero no son motivo de aviso. */
  info: string[];
  unread: { block: Block; error: string }[];
  inauguration: string | null;
}

/** Los textos vienen de webs ajenas: en una sola línea, para que ninguno pueda imitar otra parte del informe. */
export const oneLine = (s: unknown, max = 400) => {
  const t = String(s ?? '').replace(/[\s\u0085\u2028\u2029]+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
};

export function assessWorkflow(w: WorkflowSpec, runs: WorkflowRun[], now: Date): { items: ParteItem[]; info: string[] } {
  const items: ParteItem[] = [];
  const info: string[] = [];
  const add = (kind: string, line: string) => items.push({ key: `github:${w.file}:${kind}`, block: 'github', line: `«${w.name}» ${line}` });
  // Las canceladas u omitidas no cuentan ni como ejecución ni como fallo.
  const valid = runs.filter((r) => !['cancelled', 'skipped'].includes(r.conclusion ?? '')).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const last = valid[0];
  if (!last) { add('sin-ejecutar', 'no consta ninguna ejecución.'); return { items, info }; }
  const hours = Math.floor((now.getTime() - Date.parse(last.createdAt)) / 3_600_000);
  if (hours > w.maxHours) add('sin-ejecutar', `lleva ${hours} horas sin ejecutarse (máximo ${w.maxHours}).`);
  const done = valid.filter((r) => r.status === 'completed');
  const ok = done.findIndex((r) => r.conclusion === 'success');
  const streak = ok === -1 ? done.length : ok;
  if (streak >= w.maxFails) add('fallos', `ha fallado ${streak === 1 ? 'en su última ejecución' : `${streak} veces seguidas`}: ${done[0]!.url}`);
  else {
    const fails = done.filter((r) => r.conclusion !== 'success').length;
    if (streak > 0) info.push(`«${w.name}»: último intento fallido, el anterior fue bien (fallo aislado): ${done[0]!.url}`);
    else if (fails > 0) info.push(`«${w.name}»: la última fue bien; ${fails} de las últimas ${done.length} fallaron.`);
  }
  return { items, info };
}

// ── Base de datos ──
/** Todas las consultas del parte, en el orden en que se leen. Solo SELECT. */
export const PARTE_SQL = {
  estadisticas: REFRESH_SQL,
  boe: `SELECT id, rule, publication_date, title, url_html, commitment_id, suggested_status FROM ${PENDING_FROM.boe} ORDER BY detected_at`,
  consejo: `SELECT id, rule, cm_date, title, url, commitment_id FROM ${PENDING_FROM.cm} ORDER BY cm_date, title`,
  noticias: `SELECT id, section, news_date, headline, source_name, source_url, commitment_id FROM ${PENDING_FROM.news} ORDER BY news_date`,
  evaluaciones: `SELECT id, public_code, status, evaluated_by FROM ${PENDING_FROM.evaluations} ORDER BY id`,
  toma: INAUGURATION_SQL,
  plazos: DEADLINES_SQL,
} as const;
type Row = Record<string, string | null>;
export type ParteRows = Record<keyof typeof PARTE_SQL, unknown[]>;

export function itemsFromDb(rows: ParteRows, now: Date, today: string): { items: ParteItem[]; inauguration: string | null } {
  const items: ParteItem[] = [];
  const inauguration = (rows.toma[0] as { d?: string } | undefined)?.d ?? null;
  for (const raw of rows.estadisticas as RefreshRow[]) {
    const r = assessRefresh(raw, now);
    if (!isDataProblem(r)) continue;
    items.push({
      key: `dato:${r.id}:${r.state}`, block: 'estadisticas',
      line: `${r.id} · ${STATE_LABEL[r.state]} · último dato ${r.latest_period ?? 'ninguno'}${r.state === 'error' ? ` · ${oneLine(r.last_error, 200)}` : ` (${r.ageDays} días; máximo ${r.max_age_days})`}`,
    });
  }
  const code = (id: string | null | undefined) => (id ? id.toUpperCase() : null);
  for (const a of rows.boe as Row[]) {
    items.push({
      key: `boe:${a['id']}`, block: 'boe', search: { text: a['title'] ?? '', code: code(a['commitment_id']) },
      line: `${a['publication_date']} · ${a['rule']}${a['commitment_id'] ? ` · cita una norma de ${code(a['commitment_id'])}` : ''} · ${oneLine(a['title'])} · ${a['url_html'] ?? 'sin enlace'}`,
    });
  }
  for (const a of rows.consejo as Row[]) {
    items.push({
      key: `cm:${a['id']}`, block: 'consejo', search: { text: a['title'] ?? '', code: code(a['commitment_id']) },
      line: `${a['cm_date']} · ${a['rule']}${a['commitment_id'] ? ` · cita una norma de ${code(a['commitment_id'])}` : ''} · ${oneLine(a['title'])} · ${a['url']}`,
    });
  }
  for (const n of rows.noticias as Row[]) {
    items.push({
      key: `noticia:${n['id']}`, block: 'noticias',
      line: `${n['news_date']} · ${n['section']}${n['commitment_id'] ? ` ${code(n['commitment_id'])}` : ''} · ${oneLine(n['source_name'], 80)} · ${oneLine(n['headline'])} · ${oneLine(n['source_url'], 1000)}`,
    });
  }
  for (const e of rows.evaluaciones as Row[]) {
    items.push({
      key: `evaluacion:${e['id']}`, block: 'evaluaciones', quiet: e['evaluated_by'] === ANALYST_SIGNATURE,
      line: `${e['public_code']} · propuesta «${e['status']}» de ${oneLine(e['evaluated_by'], 80)}, a la espera del propietario`,
    });
  }
  for (const p of expiredDeadlines(rows.plazos as DeadlineRow[], inauguration, today)) {
    items.push({ key: `plazo:${p.code}:${p.due}`, block: 'plazos', line: `${p.code} · venció el ${p.due}${p.partido ? ` (plazo solo de ${p.partido.toUpperCase()})` : ''} · ${oneLine(p.que)}` });
  }
  return { items, inauguration };
}

export interface ParteSources {
  /** Ejecuta varias consultas de lectura y devuelve sus filas en el mismo orden. */
  queryAll(sqls: string[]): Promise<unknown[][]>;
  runs(w: WorkflowSpec): Promise<WorkflowRun[]>;
}

export async function readParte(src: ParteSources, now: Date, today: string): Promise<ParteReading> {
  const out: ParteReading = { items: [], info: [], unread: [], inauguration: null };
  const message = (e: unknown) => oneLine((e as Error)?.message ?? e, 200);
  await Promise.all([
    ...WORKFLOWS.map(async (w) => {
      try {
        const r = assessWorkflow(w, await src.runs(w), now);
        out.items.push(...r.items);
        out.info.push(...r.info);
      } catch (e) { out.unread.push({ block: 'github', error: `${w.name}: ${message(e)}` }); }
    }),
    (async () => {
      try {
        const keys = Object.keys(PARTE_SQL) as (keyof typeof PARTE_SQL)[];
        const res = await src.queryAll(keys.map((k) => PARTE_SQL[k]));
        if (res.length !== keys.length || res.some((r) => !Array.isArray(r))) throw new Error('respuesta incompleta de la base de datos');
        const db = itemsFromDb(Object.fromEntries(keys.map((k, i) => [k, res[i]])) as ParteRows, now, today);
        // La tabla de estadísticas nunca está vacía: si lo está, no se ha leído la base de datos que toca.
        if ((res[0] ?? []).length === 0) throw new Error('la base de datos no tiene estadísticas: ¿es la correcta?');
        out.items.push(...db.items);
        out.inauguration = db.inauguration;
      } catch (e) {
        const error = message(e);
        for (const block of ['estadisticas', 'boe', 'consejo', 'noticias', 'evaluaciones', 'plazos'] as Block[]) out.unread.push({ block, error });
      }
    })(),
  ]);
  const order = Object.keys(BLOCK_LABEL);
  out.items.sort((a, b) => order.indexOf(a.block) - order.indexOf(b.block));
  return out;
}

// ── Memoria: qué se ha contado ya (archivo local, fuera de Git) ──
export interface ParteMemory {
  /** key → fecha en que se dio por contado. */
  told: Record<string, string>;
  /** Lo que mostró el último parte; se da por contado con --contado, no al imprimirlo. */
  last: { at: string; items: Pick<ParteItem, 'key' | 'block' | 'line' | 'search'>[] } | null;
}
export const emptyMemory = (): ParteMemory => ({ told: {}, last: null });

export function splitParte(r: ParteReading, mem: ParteMemory): { fresh: ParteItem[]; known: ParteItem[] } {
  const isKnown = (i: ParteItem) => i.quiet === true || i.key in mem.told;
  return { fresh: r.items.filter((i) => !isKnown(i)), known: r.items.filter(isKnown) };
}

/** Olvida lo ya resuelto, para que avise de nuevo si se repite. Lo que no se ha podido leer se conserva. */
export function refreshMemory(mem: ParteMemory, r: ParteReading, at: string): ParteMemory {
  const present = new Set(r.items.map((i) => i.key));
  const prefix: Record<Block, string> = { github: 'github:', estadisticas: 'dato:', boe: 'boe:', consejo: 'cm:', noticias: 'noticia:', evaluaciones: 'evaluacion:', plazos: 'plazo:' };
  const unread = r.unread.map((u) => prefix[u.block]);
  const told = Object.fromEntries(Object.entries(mem.told).filter(([k]) => present.has(k) || unread.some((p) => k.startsWith(p))));
  const fresh = splitParte(r, { told, last: null }).fresh.map(({ key, block, line, search }) => ({ key, block, line, ...(search ? { search } : {}) }));
  return { told, last: { at, items: fresh } };
}

/** Da por contado lo que mostró el último parte. */
export function markTold(mem: ParteMemory, date: string): { mem: ParteMemory; count: number } {
  const items = mem.last?.items ?? [];
  return { mem: { told: { ...mem.told, ...Object.fromEntries(items.map((i) => [i.key, date])) }, last: null }, count: items.length };
}

// ── Texto ──
export const parteStatus = (r: ParteReading, fresh: ParteItem[]): 'OK' | 'ATENCION' => (r.unread.length || fresh.length ? 'ATENCION' : 'OK');

export function renderParte(r: ParteReading, mem: ParteMemory, header: string): string {
  const { fresh, known } = splitParte(r, mem);
  const out = [header, r.inauguration
    ? `Gobierno: toma de posesión el ${r.inauguration}. Nada anterior a esa fecha le es atribuible.`
    : 'Gobierno: sin toma de posesión anotada. Nada es atribuible todavía al nuevo Gobierno y no se puede evaluar ninguna promesa.'];
  if (r.unread.length) {
    out.push('', 'NO SE HA PODIDO LEER');
    const byError = new Map<string, string[]>();
    for (const u of r.unread) byError.set(u.error, [...(byError.get(u.error) ?? []), BLOCK_LABEL[u.block]]);
    for (const [error, blocks] of byError) out.push(`- ${[...new Set(blocks)].join(', ')}: ${error}`);
  }
  if (fresh.length) {
    out.push('', `NUEVO (${fresh.length})`);
    for (const block of Object.keys(BLOCK_LABEL) as Block[]) {
      const list = fresh.filter((i) => i.block === block);
      if (!list.length) continue;
      out.push(`${BLOCK_LABEL[block]}:`, ...list.map((i) => `- [${i.key}] ${i.line}`));
    }
  }
  if (known.length) {
    const n = new Map<Block, number>();
    for (const i of known) n.set(i.block, (n.get(i.block) ?? 0) + 1);
    out.push('', `YA CONTADO, SIN RESOLVER (${known.length}): ${[...n].map(([b, c]) => `${BLOCK_LABEL[b]} ${c}`).join(' · ')}`);
  }
  if (r.info.length) out.push('', 'INFORMATIVO', ...r.info.map((i) => `- ${i}`));
  out.push('', `MOTIVO: ${[fresh.length ? 'novedades' : '', r.unread.length ? 'no se ha podido leer todo' : ''].filter(Boolean).join(' y ') || 'nada nuevo'}`);
  out.push(`ESTADO: ${parteStatus(r, fresh)}`);
  return out.join('\n');
}
