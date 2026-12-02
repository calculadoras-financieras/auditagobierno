// Pruebas del motor de indicadores con una base de datos SQLite real (mismas migraciones que D1)
// y respuestas reales grabadas de las APIs. Sin conexión a Internet.
import { beforeEach, describe, expect, test } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOG, parseIneSeries, type CatalogEntry } from '@ag/connectors';
import {
  approveIndicatorSql, ingestApproved, insertSql, markSourceSql, planIngest, SOURCES, sqlValue, syncFichas, syncSources, type Db,
} from '../src/index.ts';

const here = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS = join(here, '..', '..', 'db', 'migrations');
const FIXTURES = join(here, '..', '..', 'connectors', 'test', 'fixtures');
const fixture = (name: string) => readFileSync(join(FIXTURES, name), 'utf8');

class SqliteDb implements Db {
  readonly label = 'sqlite de prueba';
  readonly raw: DatabaseSync;
  constructor() {
    this.raw = new DatabaseSync(':memory:');
    this.raw.exec('PRAGMA foreign_keys = ON;');
    for (const f of readdirSync(MIGRATIONS).filter((x) => x.endsWith('.sql')).sort()) {
      this.raw.exec(readFileSync(join(MIGRATIONS, f), 'utf8'));
    }
  }
  async query<T>(sql: string): Promise<T[]> {
    return this.raw.prepare(sql).all() as T[];
  }
  async exec(statements: string[]): Promise<void> {
    // Igual que D1 con --file: todo o nada.
    this.raw.exec('BEGIN');
    try {
      for (const s of statements) this.raw.exec(s);
      this.raw.exec('COMMIT');
    } catch (e) {
      this.raw.exec('ROLLBACK');
      throw e;
    }
  }
}

/** fetch simulado: responde según el código de serie que aparezca en la URL. */
function fetchFrom(map: Record<string, string>): typeof fetch {
  return (async (input: string | URL | Request) => {
    const url = String(input);
    const key = Object.keys(map).find((k) => url.includes(k));
    if (!key) return new Response('no', { status: 404 });
    return new Response(map[key], { status: 200 });
  }) as typeof fetch;
}

const ipc = CATALOG.find((c) => c.id === 'ine-ipc-variacion-anual')!;
const debt = CATALOG.find((c) => c.id === 'eurostat-deuda-publica-pib')!;
const twoEntries: CatalogEntry[] = [ipc, debt];
let counter = 0;
const seqId = () => `id-${++counter}`;

async function seedEditor(db: Db) {
  await db.exec([insertSql('users', { id: 'u-ed', name: 'Editora Prueba', email: 'ed@test.invalid', role: 'editor' })]);
}

describe('Planificador de captura', () => {
  const series = parseIneSeries(JSON.parse(fixture('ine-IPC290750.json')), { sourceUrl: 'u', fetchedAt: 'f', payloadSha256: 'h' });

  test('periodos nuevos → inserciones', () => {
    const p = planIngest('ind', series, [], 'run');
    expect(p.newPeriods).toBe(3);
    expect(p.inserts.every((r) => r.revision_of === null && r.fetch_run_id === 'run')).toBe(true);
  });

  test('mismo dato → no se inserta nada (idempotente)', () => {
    const cur = series.observations.map((o, i) => ({ id: `c${i}`, period: o.period, value_original: o.valueOriginal, data_status: o.dataStatus, source_series_code: o.sourceSeriesCode }));
    const p = planIngest('ind', series, cur, 'run');
    expect(p).toMatchObject({ newPeriods: 0, revisions: 0, unchanged: 3, inserts: [] });
  });

  test('el organismo cambia un valor o su estado → revisión enlazada a la anterior', () => {
    const last = series.observations.at(-1)!; // 2026-11, avance
    const cur = [{ id: 'viejo', period: last.period, value_original: '4.0', data_status: 'avance', source_series_code: last.sourceSeriesCode }];
    const p = planIngest('ind', series, cur, 'run');
    expect(p.revisions).toBe(1);
    expect(p.inserts.find((r) => r.period === last.period)?.revision_of).toBe('viejo');
  });
});

describe('Motor de indicadores con base de datos', () => {
  let db: SqliteDb;
  beforeEach(async () => {
    db = new SqliteDb();
    counter = 0;
  });

  test('sincronizar crea las fichas SIN aprobar ni publicar', async () => {
    const r = await syncFichas(db, CATALOG);
    expect(r.created).toHaveLength(CATALOG.length);
    const rows = await db.query<{ approved_at: string | null; published_at: string | null; methodology_text: string }>('SELECT * FROM indicators');
    expect(rows.every((x) => x.approved_at === null && x.published_at === null && x.methodology_text.length > 50)).toBe(true);
    expect((await syncFichas(db, CATALOG)).unchanged).toHaveLength(CATALOG.length);
  });

  test('sin aprobación no se captura ningún dato', async () => {
    await syncFichas(db, twoEntries);
    const res = await ingestApproved(db, { catalog: twoEntries, fetchImpl: fetchFrom({}), newId: seqId });
    expect(res.every((r) => r.status === 'omitido')).toBe(true);
    expect((await db.query<{ n: number }>('SELECT COUNT(*) AS n FROM observations'))[0]!.n).toBe(0);
  });

  test('con aprobación se capturan datos; repetir no duplica; un error queda registrado', async () => {
    await seedEditor(db);
    await syncFichas(db, twoEntries);
    await db.exec(twoEntries.flatMap((e) => approveIndicatorSql(e.id, 'u-ed', true, 'prueba')));
    const f = fetchFrom({ IPC290750: fixture('ine-IPC290750.json'), gov_10q_ggdebt: fixture('eurostat-gov_10q_ggdebt.json') });

    const first = await ingestApproved(db, { catalog: twoEntries, fetchImpl: f, newId: seqId });
    expect(first.map((r) => [r.status, r.newPeriods])).toEqual([['ok', 3], ['ok', 2]]);

    const second = await ingestApproved(db, { catalog: twoEntries, fetchImpl: f, newId: seqId });
    expect(second.map((r) => r.unchanged)).toEqual([3, 2]);
    expect((await db.query<{ n: number }>('SELECT COUNT(*) AS n FROM observations'))[0]!.n).toBe(5);

    const failing = await ingestApproved(db, { catalog: [ipc], fetchImpl: fetchFrom({}), newId: seqId });
    expect(failing[0]!.status).toBe('error');
    const runs = await db.query<{ status: string }>(`SELECT status FROM fetch_runs WHERE job = 'indicator:${ipc.id}' ORDER BY started_at`);
    expect(runs.map((r) => r.status)).toContain('error');
    expect(runs.filter((r) => r.status === 'ok')).toHaveLength(2);
  });

  test('una revisión del organismo se guarda como fila nueva y la anterior se conserva', async () => {
    await seedEditor(db);
    await syncFichas(db, [ipc]);
    await db.exec(approveIndicatorSql(ipc.id, 'u-ed', false, 'prueba'));
    await ingestApproved(db, { catalog: [ipc], fetchImpl: fetchFrom({ IPC290750: fixture('ine-IPC290750.json') }), newId: seqId });

    // El INE convierte el avance de noviembre en definitivo con otro valor.
    const revised = JSON.parse(fixture('ine-IPC290750.json'));
    const nov = revised.Data.at(-1);
    nov.Valor = 4.2;
    nov.T3_TipoDato = 'Definitivo';
    const res = await ingestApproved(db, { catalog: [ipc], fetchImpl: fetchFrom({ IPC290750: JSON.stringify(revised) }), newId: seqId });
    expect(res[0]).toMatchObject({ status: 'ok', revisions: 1, unchanged: 2 });

    const all = await db.query<{ value_original: string; data_status: string }>(`SELECT value_original, data_status FROM observations WHERE period = '2026-11' ORDER BY captured_at, id`);
    expect(all).toEqual([{ value_original: '4.1', data_status: 'avance' }, { value_original: '4.2', data_status: 'definitivo' }]);
    const current = await db.query<{ value_original: string }>(`SELECT value_original FROM v_observations_current WHERE indicator_id = ${sqlValue(ipc.id)} AND period = '2026-11'`);
    expect(current[0]!.value_original).toBe('4.2');
  });

  test('si cambia el texto de una ficha aprobada, la sincronización anula la aprobación', async () => {
    await seedEditor(db);
    await syncFichas(db, [ipc]);
    await db.exec(approveIndicatorSql(ipc.id, 'u-ed', true, 'prueba'));
    const r = await syncFichas(db, [{ ...ipc, definition: ipc.definition + ' (texto cambiado)' }]);
    expect(r.approvalRevoked).toEqual([ipc.id]);
    const [row] = await db.query<{ approved_at: string | null; published_at: string | null }>(`SELECT approved_at, published_at FROM indicators WHERE id = ${sqlValue(ipc.id)}`);
    expect(row).toEqual({ approved_at: null, published_at: null });
  });

  test('la aprobación queda en el registro de auditoría y un revisor no puede aprobar', async () => {
    await seedEditor(db);
    await db.exec([insertSql('users', { id: 'u-rev', name: 'Revisor', email: 'rev@test.invalid', role: 'revisor' })]);
    await syncFichas(db, [ipc]);
    await expect(db.exec(approveIndicatorSql(ipc.id, 'u-rev', false, 'x'))).rejects.toThrow(/editor o administrador/);
    await db.exec(approveIndicatorSql(ipc.id, 'u-ed', true, 'aprobada en revisión'));
    const log = await db.query<{ actor: string; action: string }>(`SELECT actor, action FROM audit_log WHERE entity_id = ${sqlValue(ipc.id)}`);
    expect(log).toEqual([{ actor: 'u-ed', action: 'aprobar_y_publicar' }]);
  });
});

describe('SQL seguro', () => {
  test('escapa comillas y rechaza valores peligrosos', () => {
    expect(sqlValue("D'Hondt")).toBe("'D''Hondt'");
    expect(sqlValue(null)).toBe('NULL');
    expect(() => sqlValue(Number.NaN)).toThrow();
    expect(() => sqlValue('a\u0000b')).toThrow();
    expect(() => insertSql('x; DROP TABLE users', { a: 1 })).toThrow();
  });
});

describe('Frecuencia de consulta (ejecuciones programadas)', () => {
  test('cada indicador sigue su propio ritmo: el IPC (diario) se consulta al día siguiente; la EPA (semanal), no antes de 156 horas', async () => {
    const db = new SqliteDb();
    await seedEditor(db);
    const epa = CATALOG.find((c) => c.id === 'ine-epa-tasa-paro')!;
    await syncFichas(db, [ipc, epa]);
    await db.exec([...approveIndicatorSql(ipc.id, 'u-ed', true, 'p'), ...approveIndicatorSql(epa.id, 'u-ed', true, 'p')]);
    const f = fetchFrom({ IPC290750: fixture('ine-IPC290750.json'), EPA452434: fixture('ine-EPA452434.json') });
    await ingestApproved(db, { catalog: [ipc, epa], fetchImpl: f, newId: seqId });
    const t = (h: number) => new Date(Date.now() + h * 3_600_000);
    const at24 = await ingestApproved(db, { catalog: [ipc, epa], fetchImpl: f, newId: seqId, respectFrequency: true, now: t(24) });
    expect(at24.map((r) => r.status)).toEqual(['ok', 'omitido']);
    const at72 = await ingestApproved(db, { catalog: [ipc, epa], fetchImpl: f, newId: seqId, respectFrequency: true, now: t(72) });
    expect(at72.map((r) => r.status)).toEqual(['ok', 'omitido']);
    const at160 = await ingestApproved(db, { catalog: [ipc, epa], fetchImpl: f, newId: seqId, respectFrequency: true, now: t(160) });
    expect(at160.map((r) => r.status)).toEqual(['ok', 'ok']);
    // El control de actualización de cada indicador queda registrado en la base de datos.
    const ctl = await db.query<{ indicator_id: string; check_every: string; max_age_days: number }>('SELECT indicator_id, check_every, max_age_days FROM indicator_refresh ORDER BY indicator_id');
    expect(ctl).toEqual([{ indicator_id: epa.id, check_every: 'semanal', max_age_days: epa.refresh.maxAgeDays }, { indicator_id: ipc.id, check_every: 'diaria', max_age_days: ipc.refresh.maxAgeDays }]);
    const st = await db.query<{ id: string; latest_period: string | null; last_status: string }>('SELECT id, latest_period, last_status FROM v_data_refresh_status ORDER BY id');
    expect(st.every((r) => r.last_status === 'ok' && r.latest_period)).toBe(true);
    const manual = await ingestApproved(db, { catalog: [epa], fetchImpl: f, newId: seqId });
    expect(manual[0]!.status).toBe('ok'); // a mano siempre se consulta
  });
});

describe('Catálogo de fuentes', () => {
  test('se sincroniza sin duplicar y anota comprobaciones y errores seguidos', async () => {
    const db = new SqliteDb();
    await syncSources(db);
    await syncSources(db);
    expect((await db.query<{ n: number }>('SELECT COUNT(*) AS n FROM sources'))[0]!.n).toBe(SOURCES.length);
    await db.exec([markSourceSql('src-ine-api', 'error', 'fallo'), markSourceSql('src-ine-api', 'error', 'fallo')]);
    expect((await db.query<{ consecutive_errors: number }>(`SELECT consecutive_errors FROM sources WHERE id = 'src-ine-api'`))[0]!.consecutive_errors).toBe(2);
    await db.exec([markSourceSql('src-ine-api', 'ok')]);
    expect((await db.query<{ consecutive_errors: number; last_result: string }>(`SELECT consecutive_errors, last_result FROM sources WHERE id = 'src-ine-api'`))[0]).toEqual({ consecutive_errors: 0, last_result: 'ok' });
  });
});

// ── Envío en trozos cuando falla la subida del lote ──
import { chunkStatements } from '../src/db.ts';
describe('chunkStatements', () => {
  test('agrupa sin partir sentencias, añade «;» y respeta el máximo', () => {
    expect(chunkStatements(['SELECT 1', 'SELECT 2;', 'SELECT 3;'], 20)).toEqual(['SELECT 1;\nSELECT 2;', 'SELECT 3;']);
    expect(() => chunkStatements(['SELECT ' + 'x'.repeat(50)], 20)).toThrow(/supera/);
  });
});
