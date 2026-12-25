// Propuestas de evaluación: formato y carga sin aprobar. Datos FICTICIOS.
import { describe, expect, test } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Db } from '@ag/indicators';
import { EvaluationFileSchema, planEvaluations } from '../src/evaluation.ts';

const MIG = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'db', 'migrations');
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

function seed(db: SqliteDb, withInauguration: boolean) {
  const x = (s: string) => db.raw.exec(s);
  x(`INSERT INTO users (id, email, name, role) VALUES ('u-ed', 'ed@test.invalid', 'Editora', 'editor')`);
  x(`INSERT INTO evidences (id, kind, original_url, accessed_at, created_by, approved_by, approved_at) VALUES ('ev', 'programa_electoral', 'https://example.invalid/p.pdf', '2030-01-01', 'u-ed', 'u-ed', '2030-01-01')`);
  x(`INSERT INTO commitments (id, public_code, origin, normalized_text, category_id, commitment_type, created_by, workflow_status) VALUES ('pp-viv-9001', 'PP-VIV-9001', 'individual', 'Compromiso ficticio', 'vivienda', 'legislativo', 'u-ed', 'en_revision')`);
  x(`INSERT INTO commitment_parties (commitment_id, party_id) VALUES ('pp-viv-9001', 'pp')`);
  x(`INSERT INTO statements (id, commitment_id, party_id, quote_text, statement_kind, evidence_id, page_number, extracted_by, verification_status, created_by, approved_by, approved_at) VALUES ('st', 'pp-viv-9001', 'pp', 'Cita ficticia', 'promesa_explicita', 'ev', 3, 'regla', 'verificado', 'u-ed', 'u-ed', '2030-01-01')`);
  x(`UPDATE commitments SET workflow_status = 'aprobado', approved_by = 'u-ed', approved_at = '2030-01-01' WHERE id = 'pp-viv-9001'`);
  x(`UPDATE commitments SET workflow_status = 'publicado', published_at = '2030-01-01' WHERE id = 'pp-viv-9001'`);
  x(`INSERT INTO methodologies (id, commitment_id, version, commitment_type, description_plain, created_by) VALUES ('pp-viv-9001--m1', 'pp-viv-9001', 1, 'legislativo', 'Metodología ficticia', 'u-ed')`);
  x(`INSERT INTO methodology_approvals (methodology_id, approved_by) VALUES ('pp-viv-9001--m1', 'u-ed')`);
  if (withInauguration) {
    x(`INSERT INTO legislatures (id, number) VALUES ('L-PRUEBA', 99)`);
    x(`UPDATE settings SET value = 'L-PRUEBA' WHERE key = 'legislatura_referencia'`);
    x(`INSERT INTO legislature_events (id, legislature_id, kind, event_date, status, description, source_title, source_url, approved_by, approved_at) VALUES ('t', 'L-PRUEBA', 'toma_posesion', '2020-01-01', 'ocurrido', 'Toma ficticia de prueba', 'Fuente ficticia de prueba', 'https://example.invalid/boe', 'u-ed', '2020-01-01')`);
  }
}

const proposal = (o: Record<string, unknown> = {}) => EvaluationFileSchema.parse({
  id: 'pp-viv-9001--20300115-01', codigo: 'PP-VIV-9001', metodologia_version: 1, estado: 'en_ejecucion',
  justificacion: 'El Consejo de Ministros aprobó el proyecto de ley ficticio y lo remitió a las Cortes, primer paso de la metodología.',
  fecha_referencia: '2030-01-14',
  pruebas: [{ id: 'boe-ficticio-1', tipo: 'norma_juridica', url: 'https://example.invalid/boe-1', titulo: 'Proyecto de ley ficticio', organismo: 'BOE', fecha_publicacion: '2030-01-14', extracto: null }],
  valores: null, preparada_por: 'asistente', notas_revision: null, ...o,
});

describe('propuestas de evaluación', () => {
  test('formato: id ligado al código y prueba obligatoria para estados afirmativos', () => {
    expect(() => proposal({ id: 'otro--20300115-01' })).toThrow(/código/);
    expect(() => proposal({ pruebas: [] })).toThrow(/prueba oficial/);
    expect(proposal({ estado: 'sin_avances_acreditados', pruebas: [] }).estado).toBe('sin_avances_acreditados');
  });
  test('se cargan sin aprobar, con sus pruebas, y no se repiten', async () => {
    const db = new SqliteDb(); seed(db, true);
    const { statements, report } = await planEvaluations(db, [proposal()], '2030-01-15');
    expect(report).toEqual({ created: ['pp-viv-9001--20300115-01'], skipped: [], errors: [] });
    await db.exec(statements);
    expect(await db.query('SELECT id FROM v_pending_evaluations')).toEqual([{ id: 'pp-viv-9001--20300115-01' }]);
    expect(await db.query(`SELECT approved_at FROM evidences WHERE id = 'boe-ficticio-1'`)).toEqual([{ approved_at: null }]);
    expect((await planEvaluations(db, [proposal()], '2030-01-15')).report.skipped).toEqual(['pp-viv-9001--20300115-01']);
  });
  test('metodología que no es la vigente → error; sin toma de posesión la base de datos lo rechaza', async () => {
    const db = new SqliteDb(); seed(db, false);
    expect((await planEvaluations(db, [proposal({ metodologia_version: 2 })], '2030-01-15')).report.errors[0]).toMatch(/versión 1/);
    const { statements } = await planEvaluations(db, [proposal()], '2030-01-15');
    await expect(db.exec(statements)).rejects.toThrow(/toma de posesión/);
  });
});

// ── Vigilancia del Consejo de Ministros (datos FICTICIOS) ──
import { matchCmReference, watchCmReferences } from '../src/cm-watch.ts';
describe('vigilancia del Consejo de Ministros', () => {
  const ref = { date: '2031-01-14', url: 'https://www.lamoncloa.gob.es/consejodeministros/referencias/Paginas/2031/20310114-referencia-x.aspx', items: [
    { ministry: 'Vivienda', type: 'anteproyecto_ley' as const, title: 'ANTEPROYECTO DE LEY ficticio del suelo.' },
    { ministry: 'Hacienda', type: 'acuerdo' as const, title: 'ACUERDO que modifica la Ley 99/2030 de prueba.' },
    { ministry: 'Defensa', type: 'acuerdo' as const, title: 'ACUERDO ficticio sin relación.' },
  ] };
  const norms = [{ boeId: 'BOE-A-2030-1', shortName: 'Ley 99/2030', commitmentId: 'pp-viv-9001', derogationWatch: true }];
  test('iniciativas legislativas y normas vigiladas; lo demás no genera alerta', () => {
    expect(matchCmReference(ref, norms).map((a) => [a.rule, a.commitmentId])).toEqual([['iniciativa_legislativa', null], ['norma_afectada', 'pp-viv-9001']]);
  });
  test('repetir la vigilancia no duplica alertas', async () => {
    const db = new SqliteDb(); seed(db, false);
    await watchCmReferences(db, [ref], { norms });
    const r = await watchCmReferences(db, [ref], { norms });
    expect(r.pending).toBe(2);
  });
  test('una alerta guardada con espacios de más no se duplica al corregir su título', async () => {
    const db = new SqliteDb(); seed(db, false);
    const con = (title: string) => ({ ...ref, items: [{ ministry: 'Hacienda', type: 'real_decreto_ley' as const, title }] });
    await watchCmReferences(db, [con("REAL DECRETO-LEY ficticio sobre l'Oriente .")], { norms });
    expect((await watchCmReferences(db, [con("REAL DECRETO-LEY ficticio sobre l'Oriente.")], { norms })).pending).toBe(1);
    expect((await watchCmReferences(db, [con('REAL DECRETO-LEY ficticio distinto.')], { norms })).pending).toBe(2);
  });
  test('una norma no reconocida deja alerta para que la mire una persona, aunque su título sea larguísimo', async () => {
    const title = `PROYECTO de reforma del artículo 43 ${'ficticio '.repeat(300)}`;
    const rara = { ...ref, items: [{ ministry: 'Presidencia', type: 'otro' as const, title }, { ministry: 'Exteriores', type: 'otro' as const, title: 'BALANCE ficticio.' }] };
    const [a, ...more] = matchCmReference(rara, norms);
    expect([a!.rule, a!.type, more.length]).toEqual(['iniciativa_legislativa', 'otro', 0]);
    expect(a!.detail).toMatch(/no reconoce/);
    const db = new SqliteDb(); seed(db, false);
    expect((await watchCmReferences(db, [rara], { norms })).pending).toBe(1);
  });
});
