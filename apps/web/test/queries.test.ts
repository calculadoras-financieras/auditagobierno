// Pruebas de las consultas SQL de la web contra SQLite con las migraciones reales (datos FICTICIOS, solo aquí).
import { beforeAll, describe, expect, test } from 'vitest';
import { FakeD1 } from './d1-sqlite.ts';
import { cleanFilters, filterOptions, getCommitment, listCommitments } from '../src/lib/commitments.ts';
import { getIndicator, getRelations, getSeries, getVerifiedLegislatureStart, listIndicators } from '../src/lib/indicators.ts';
import { getAuditStatus } from '../src/lib/status.ts';
import { listCorrections, listSources } from '../src/lib/transparency.ts';
import { commitmentIndicatorLinks, commitmentSparks, loadIndicatorSparks } from '../src/lib/panels.ts';

const d1 = new FakeD1();
const db = d1.asD1();
const x = (sql: string) => d1.raw.exec(sql);

beforeAll(() => {
  x(`INSERT INTO users (id, email, name, role) VALUES ('u', 'u@test.invalid', 'Editor', 'editor')`);
  for (const [id, org] of [['ind-a', 'INE'], ['ind-b', 'Eurostat']]) {
    x(`INSERT INTO indicators (id, name, definition, organism, connector, unit, periodicity, source_url, methodology_text, category_id, approved_by, approved_at, published_at)
       VALUES ('${id}', 'Indicador ${id}', 'Def', '${org}', 'ine', '%', 'mensual', 'https://example.invalid', 'Metodología', 'economia', 'u', '2026-11-30', '2026-11-30')`);
  }
  x(`INSERT INTO observations (id, indicator_id, period, period_start, period_end, value_original, value_numeric, unit, data_status, source_series_code)
     VALUES ('o1', 'ind-a', '2026-09', '2026-09-01', '2026-09-30', '1.5', 1.5, '%', 'definitivo', 'S'),
            ('o2', 'ind-a', '2026-10', '2026-10-01', '2026-10-31', '1.7', 1.7, '%', 'avance', 'S')`);
  x(`INSERT INTO indicator_relations (indicator_a, indicator_b, relation, methodological_note) VALUES ('ind-a', 'ind-b', 'misma_magnitud_otra_fuente', 'Nota')`);
  x(`INSERT INTO evidences (id, kind, original_url, title, accessed_at, sha256, created_by, approved_by, approved_at)
     VALUES ('ev', 'programa_electoral', 'https://example.invalid/p.pdf', 'Programa ficticio', '2026-11-30', '${'c'.repeat(64)}', 'u', 'u', '2026-11-30')`);
  for (const [code, parties, cat] of [['PP-VIV-9001', ['pp'], 'vivienda'], ['PPVOX-ECO-9002', ['pp', 'vox'], 'economia']] as const) {
    const id = code.toLowerCase();
    x(`INSERT INTO commitments (id, public_code, origin, normalized_text, category_id, commitment_type, created_by, workflow_status)
       VALUES ('${id}', '${code}', '${parties.length > 1 ? 'compartido' : 'individual'}', 'Compromiso ficticio ${code}', '${cat}', 'cuantitativo', 'u', 'en_revision')`);
    for (const p of parties) {
      x(`INSERT INTO commitment_parties (commitment_id, party_id) VALUES ('${id}', '${p}')`);
      x(`INSERT INTO statements (id, commitment_id, party_id, quote_text, statement_kind, evidence_id, page_number, extracted_by, verification_status, created_by, approved_by, approved_at)
         VALUES ('${id}-${p}', '${id}', '${p}', 'Cita ficticia', 'promesa_explicita', 'ev', 4, 'humano', 'verificado', 'u', 'u', '2026-11-30')`);
    }
    x(`UPDATE commitments SET workflow_status = 'aprobado', approved_by = 'u', approved_at = '2026-11-30' WHERE id = '${id}'`);
    x(`UPDATE commitments SET workflow_status = 'publicado', published_at = '2026-11-30' WHERE id = '${id}'`);
  }
  // Uno en revisión: nunca debe aparecer
  x(`INSERT INTO commitments (id, public_code, origin, normalized_text, category_id, commitment_type, created_by, workflow_status)
     VALUES ('vox-fis-9003', 'VOX-FIS-9003', 'individual', 'No publicado', 'fiscalidad', 'cualitativo', 'u', 'en_revision')`);
});

describe('Consultas de compromisos', () => {
  test('el listado solo muestra publicados y filtra por partido, área, estado y tipo', async () => {
    expect((await listCommitments(db, {})).map((c) => c.public_code)).toEqual(['PPVOX-ECO-9002', 'PP-VIV-9001']);
    expect((await listCommitments(db, { partido: 'vox' })).map((c) => c.public_code)).toEqual(['PPVOX-ECO-9002']);
    expect((await listCommitments(db, { categoria: 'vivienda' })).map((c) => c.public_code)).toEqual(['PP-VIV-9001']);
    expect(await listCommitments(db, { estado: 'cumplido' })).toHaveLength(0);
    expect((await listCommitments(db, { tipo: 'cuantitativo' })).length).toBe(2);
    expect((await listCommitments(db, {}))[0]!.parties).toBe('PP, VOX');
  });

  test('opciones de filtro con recuentos', async () => {
    const o = await filterOptions(db);
    expect(o.parties).toEqual([{ id: 'pp', acronym: 'PP', n: 2 }, { id: 'vox', acronym: 'VOX', n: 1 }]);
    expect(o.categories.map((c) => c.id)).toEqual(['economia', 'vivienda']);
  });

  test('los filtros ignoran valores no válidos', () => {
    expect(cleanFilters(new URLSearchParams('partido=pp&estado=x%27%20OR%201=1'))).toEqual({ partido: 'pp', categoria: undefined, estado: undefined, tipo: undefined });
  });

  test('ficha completa de un compromiso publicado; uno en revisión no existe para el público', async () => {
    const r = await getCommitment(db, 'PPVOX-ECO-9002');
    expect(r?.statements.map((s) => s.party_acronym)).toEqual(['PP', 'VOX']);
    expect(r?.statements[0]!.page_number).toBe(4);
    expect(r?.history.length).toBeGreaterThan(0);
    expect(await getCommitment(db, 'VOX-FIS-9003')).toBeNull();
  });
});

describe('Consultas de indicadores y portada', () => {
  test('listado, serie, relaciones y legislatura', async () => {
    const list = await listIndicators(db);
    expect(list.find((i) => i.id === 'ind-a')).toMatchObject({ last_period: '2026-10', last_status: 'avance', observations: 2 });
    expect((await getIndicator(db, 'ind-a'))?.organism).toBe('INE');
    expect((await getSeries(db, 'ind-a')).map((o) => o.period)).toEqual(['2026-09', '2026-10']);
    expect((await getRelations(db, 'ind-b')).map((r) => r.other_id)).toEqual(['ind-a']);
    expect(await getVerifiedLegislatureStart(db)).toBeNull();
  });

  test('estado de la portada', async () => {
    const s = await getAuditStatus(db);
    expect(s).toMatchObject({ database: 'ok', commitmentsPublished: 2, indicatorsPublished: 2 });
    expect(s.countsByParty.map((c) => c.acronym)).toEqual(['PP', 'VOX']);
  });
});

describe('Transparencia: fuentes y correcciones', () => {
  test('fuentes activas con su última comprobación; las inactivas no se publican', async () => {
    x(`INSERT INTO sources (id, name, entity, party_id, source_type, url, access_method, frequency, last_checked_at, last_result) VALUES
       ('s1', 'Fuente de prueba', 'Organismo', NULL, 'estadistica', 'https://example.invalid/a', 'api', 'diaria', '2026-12-01T10:00:00Z', 'ok'),
       ('s2', 'Programa de prueba', 'Partido', 'pp', 'programa_electoral', 'https://example.invalid/b', 'descarga', 'mensual', NULL, NULL)`);
    x(`INSERT INTO sources (id, name, entity, source_type, url, access_method, frequency, active) VALUES ('s3', 'Inactiva', 'X', 'otro', 'https://example.invalid/c', 'manual', 'manual', 0)`);
    const list = await listSources(db);
    expect(list.map((s) => s.id).sort()).toEqual(['s1', 's2']);
    expect(list.find((s) => s.id === 's2')?.party_acronym).toBe('PP');
    expect((await getAuditStatus(db)).lastSourceCheckAt).toBe('2026-12-01T10:00:00Z');
  });
  test('correcciones públicas con el código del compromiso; la ficha avisa de la corrección', async () => {
    expect(await listCorrections(db)).toEqual([]);
    x(`INSERT INTO corrections (id, entity, entity_id, what_was, what_is, reason, approved_by) VALUES ('k', 'commitments', 'pp-viv-9001', 'Texto anterior', 'Texto nuevo', 'Errata', 'u')`);
    const c = await listCorrections(db);
    expect(c[0]).toMatchObject({ public_code: 'PP-VIV-9001', reason: 'Errata' });
    expect((await getCommitment(db, 'PP-VIV-9001'))?.corrections).toHaveLength(1);
  });
});

describe('Paneles gráficos', () => {
  test('minigráfica por indicador con su último dato; el indicador sin datos no tiene panel', async () => {
    const sparks = await loadIndicatorSparks(db);
    expect(sparks.get('ind-a')).toMatchObject({ value: '1,7 %', period: 'octubre 2026', organism: 'INE', categoryId: 'economia' });
    expect(sparks.get('ind-a')?.svg).toContain('spark-line');
    expect(sparks.has('ind-b')).toBe(false);
  });
  test('cada compromiso publicado enlaza con su indicador (directo primero); los no publicados no aparecen', async () => {
    x(`INSERT INTO commitment_indicators (commitment_id, indicator_id, relation, note) VALUES
         ('pp-viv-9001', 'ind-b', 'contextual', NULL), ('pp-viv-9001', 'ind-a', 'directa', NULL), ('vox-fis-9003', 'ind-a', 'directa', NULL)`);
    const links = await commitmentIndicatorLinks(db);
    expect(links.get('pp-viv-9001')).toBe('ind-a');
    expect(links.has('vox-fis-9003')).toBe(false);
    expect((await commitmentSparks(db)).get('pp-viv-9001')?.indicatorId).toBe('ind-a');
  });
});
