// Vigilancia del BOE con sumarios REALES grabados (BOE de 17-11-2023 y 21-11-2023) y SQLite con las migraciones.
import { describe, expect, test } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseBoeSumario } from '@ag/connectors';
import { insertSql, type Db } from '@ag/indicators';
import { checkDerogations, derogationStatus, lastDays, matchSumario, shortNormName, watchBoeDays, type WatchedNorm } from '../src/index.ts';

const here = dirname(fileURLToPath(import.meta.url));
const FIX = join(here, '..', '..', 'connectors', 'test', 'fixtures');
const MIG = join(here, '..', '..', 'db', 'migrations');
const meta = { sourceUrl: 'u', fetchedAt: 'f', payloadSha256: 'h' };
const sumario = (d: string) => parseBoeSumario(JSON.parse(readFileSync(join(FIX, `boe-sumario-${d}.json`), 'utf8')), meta);

class SqliteDb implements Db {
  readonly label = 'sqlite';
  readonly raw = new DatabaseSync(':memory:');
  constructor() {
    this.raw.exec('PRAGMA foreign_keys = ON;');
    for (const f of readdirSync(MIG).filter((x) => x.endsWith('.sql')).sort()) this.raw.exec(readFileSync(join(MIG, f), 'utf8'));
  }
  async query<T>(sql: string) { return this.raw.prepare(sql).all() as T[]; }
  async exec(st: string[]) {
    this.raw.exec('BEGIN');
    try { for (const s of st) this.raw.exec(s); this.raw.exec('COMMIT'); } catch (e) { this.raw.exec('ROLLBACK'); throw e; }
  }
}

const item = (id: string, titulo: string) => ({
  identificador: id, titulo, fechaPublicacion: '2027-03-01', seccionCodigo: '1', seccionNombre: '', departamento: '', epigrafe: null, urlPdf: null, urlHtml: null, urlXml: null,
});

describe('Reglas sobre el sumario', () => {
  test('detecta el nombramiento del Presidente del Gobierno (BOE real de 17-11-2023)', () => {
    const a = matchSumario(sumario('20231117').items, []);
    expect(a.filter((x) => x.rule === 'nombramiento_presidente').map((x) => x.item.identificador)).toEqual(['BOE-A-2023-23302']);
  });
  test('detecta el nombramiento de ministros (BOE real de 21-11-2023)', () => {
    const a = matchSumario(sumario('20231121').items, []);
    expect(a.some((x) => x.rule === 'nombramiento_ministro' && x.item.identificador === 'BOE-A-2023-23543')).toBe(true);
  });
  test('un sumario sin nombramientos no genera alertas de nombramiento', () => {
    expect(matchSumario(sumario('20261128').items, []).filter((x) => x.rule.startsWith('nombramiento'))).toHaveLength(0);
  });
  test('cita de una norma vigilada en el título → alerta ligada al compromiso (nunca la propia norma)', () => {
    const norms: WatchedNorm[] = [{ boeId: 'BOE-A-2023-12203', shortName: 'Ley 12/2023', commitmentId: 'ppvox-viv-0001', derogationWatch: true }];
    const a = matchSumario([
      item('BOE-A-2027-1', 'Ley 3/2027, de 1 de marzo, por la que se deroga la Ley 12/2023, de 24 de mayo, por el derecho a la vivienda.'),
      item('BOE-A-2023-12203', 'Ley 12/2023, de 24 de mayo'),
    ], norms);
    expect(a.map((x) => [x.rule, x.item.identificador, x.commitmentId])).toEqual([['norma_afectada', 'BOE-A-2027-1', 'ppvox-viv-0001']]);
  });
  test('nombre corto de una norma', () => {
    expect(shortNormName('Ley Orgánica 1/2024, de 10 de junio, de amnistía')).toBe('Ley Orgánica 1/2024');
    expect(shortNormName('Real Decreto Legislativo 8/2015, de 30 de octubre, por el que se aprueba')).toBe('Real Decreto Legislativo 8/2015');
  });
  test('últimos días', () => {
    expect(lastDays(3, new Date('2026-12-01T10:00:00Z'))).toEqual(['2026-11-29', '2026-11-30', '2026-12-01']);
  });
});

const fakeFetch = (body: string, status = 200) => (async () => new Response(body, { status })) as unknown as typeof fetch;

describe('Derogaciones (API de legislación consolidada)', () => {
  test('vigente / derogada / respuesta no reconocible', async () => {
    const ok = JSON.stringify({ data: [{ titulo: 'Ley 12/2023', estatus_derogacion: 'N' }] });
    expect((await derogationStatus('BOE-A-2023-12203', fakeFetch(ok))).derogated).toBe(false);
    const der = JSON.stringify({ data: [{ titulo: 'Ley 12/2023', estatus_derogacion: 'S', fecha_derogacion: '20270301' }] });
    expect(await derogationStatus('BOE-A-2023-12203', fakeFetch(der))).toMatchObject({ derogated: true, date: '20270301' });
    await expect(derogationStatus('BOE-A-2023-12203', fakeFetch(JSON.stringify({ data: [{}] })))).rejects.toThrow(/estatus_derogacion/);
    await expect(derogationStatus('no-valido', fakeFetch(ok))).rejects.toThrow();
  });

  test('con base de datos: solo vigila metodologías aprobadas, sugiere «cumplido», no duplica y nunca evalúa sola', async () => {
    const db = new SqliteDb();
    const x = (s: string) => db.raw.exec(s);
    x(`INSERT INTO users (id, email, name, role) VALUES ('u', 'u@test.invalid', 'Editor', 'editor')`);
    x(`INSERT INTO evidences (id, kind, original_url, accessed_at, sha256, created_by, approved_by, approved_at) VALUES ('ev', 'programa_electoral', 'https://example.invalid/p.pdf', '2026-11-30', '${'d'.repeat(64)}', 'u', 'u', '2026-11-30')`);
    x(`INSERT INTO commitments (id, public_code, origin, normalized_text, category_id, commitment_type, created_by, workflow_status) VALUES ('c', 'PP-VIV-9999', 'individual', 'Compromiso ficticio de prueba', 'vivienda', 'legislativo', 'u', 'en_revision')`);
    x(`INSERT INTO commitment_parties (commitment_id, party_id) VALUES ('c', 'pp')`);
    x(`INSERT INTO statements (id, commitment_id, party_id, quote_text, statement_kind, evidence_id, page_number, extracted_by, verification_status, created_by, approved_by, approved_at) VALUES ('s', 'c', 'pp', 'Cita ficticia', 'promesa_explicita', 'ev', 1, 'humano', 'verificado', 'u', 'u', '2026-11-30')`);
    x(`UPDATE commitments SET workflow_status = 'aprobado', approved_by = 'u', approved_at = 'x' WHERE id = 'c'`);
    x(`UPDATE commitments SET workflow_status = 'publicado', published_at = 'x' WHERE id = 'c'`);
    const formula = JSON.stringify({
      normas_afectadas: [{ boe_id: 'BOE-A-2023-12203', titulo: 'Ley 12/2023, de 24 de mayo, por el derecho a la vivienda' }],
      comprobacion_automatica: 'Si figura como derogada se propone cumplido.',
    });
    await db.exec([insertSql('methodologies', { id: 'm', commitment_id: 'c', version: 1, commitment_type: 'legislativo', description_plain: 'd', formula_json: formula, created_by: 'u' })]);
    await db.exec([insertSql('fetch_runs', { id: 'r', job: 'test' })]);
    const der = fakeFetch(JSON.stringify({ data: [{ titulo: 'Ley 12/2023', estatus_derogacion: 'S', fecha_derogacion: '20270301' }] }));

    expect(await checkDerogations(db, { fetchImpl: der, runId: 'r' })).toEqual([]); // metodología sin aprobar: no se vigila
    x(`INSERT INTO methodology_approvals (methodology_id, approved_by) VALUES ('m', 'u')`);
    expect(await checkDerogations(db, { fetchImpl: der, runId: 'r' })).toEqual([{ boeId: 'BOE-A-2023-12203', derogated: true }]);
    await checkDerogations(db, { fetchImpl: der, runId: 'r' }); // repetir no duplica

    const alerts = await db.query<{ rule: string; suggested_status: string; status: string; publication_date: string }>(
      'SELECT rule, suggested_status, status, publication_date FROM boe_alerts');
    expect(alerts).toEqual([{ rule: 'derogacion', suggested_status: 'cumplido', status: 'pendiente', publication_date: '2027-03-01' }]);
    expect(await db.query('SELECT * FROM evaluations')).toHaveLength(0);
    await expect(db.exec(['DELETE FROM boe_alerts'])).rejects.toThrow(/no se borran/);

    const sum = readFileSync(join(FIX, 'boe-sumario-20261128.json'), 'utf8');
    const r = await watchBoeDays(db, ['2026-11-28'], { fetchImpl: fakeFetch(sum), runId: 'r' });
    expect(r).toMatchObject({ daysWithBoe: 1, norms: 1 });
  });
});
