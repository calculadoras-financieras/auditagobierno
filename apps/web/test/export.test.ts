// Pruebas de los datos abiertos (RNF-6) con la base de datos real en SQLite. Datos FICTICIOS, solo aquí.
import { beforeAll, describe, expect, test } from 'vitest';
import { FakeD1 } from './d1-sqlite.ts';
import { DATASETS, datasetById, toCsv, toJson } from '../src/lib/export.ts';

const d1 = new FakeD1();
const db = d1.asD1();
const x = (sql: string) => d1.raw.exec(sql);
const SITE = 'https://ejemplo.invalid';

beforeAll(() => {
  x(`INSERT INTO users (id, email, name, role) VALUES ('u-secreto', 'persona@test.invalid', 'Editora', 'editor')`);
  x(`INSERT INTO evidences (id, kind, original_url, title, accessed_at, sha256, created_by, approved_by, approved_at)
     VALUES ('ev', 'programa_electoral', 'https://example.invalid/p.pdf', 'Programa ficticio', '2026-11-30', '${'c'.repeat(64)}', 'u-secreto', 'u-secreto', '2026-11-30')`);
  for (const [code, status] of [['PP-VIV-9001', 'publicado'], ['PP-VIV-9002', 'en_revision']] as const) {
    const id = code.toLowerCase();
    x(`INSERT INTO commitments (id, public_code, origin, normalized_text, category_id, commitment_type, created_by, workflow_status)
       VALUES ('${id}', '${code}', 'individual', '=Texto ficticio, con "comillas"', 'vivienda', 'cuantitativo', 'u-secreto', 'en_revision')`);
    x(`INSERT INTO commitment_parties (commitment_id, party_id) VALUES ('${id}', 'pp')`);
    x(`INSERT INTO statements (id, commitment_id, party_id, quote_text, statement_kind, evidence_id, page_number, extracted_by, verification_status, created_by, approved_by, approved_at)
       VALUES ('${id}-d1', '${id}', 'pp', 'Cita ficticia ${code}', 'promesa_explicita', 'ev', 4, 'humano', 'verificado', 'u-secreto', 'u-secreto', '2026-11-30')`);
    if (status === 'publicado') {
      x(`UPDATE commitments SET workflow_status = 'aprobado', approved_by = 'u-secreto', approved_at = '2026-11-30' WHERE id = '${id}'`);
      x(`UPDATE commitments SET workflow_status = 'publicado', published_at = '2026-11-30' WHERE id = '${id}'`);
    }
  }
  for (const [iid, pub] of [['ind-pub', true], ['ind-oculto', false]] as const) {
    x(`INSERT INTO indicators (id, name, definition, organism, connector, unit, periodicity, source_url, methodology_text, category_id, approved_by, approved_at, published_at)
       VALUES ('${iid}', 'Indicador ${iid}', 'Def', 'INE', 'ine', '%', 'mensual', 'https://example.invalid', 'Metodología', 'economia', 'u-secreto', '2026-11-30', ${pub ? "'2026-11-30'" : 'NULL'})`);
    x(`INSERT INTO observations (id, indicator_id, period, period_start, period_end, value_original, value_numeric, unit, data_status, source_series_code)
       VALUES ('o-${iid}', '${iid}', '2026-10', '2026-10-01', '2026-10-31', '-0,5', -0.5, '%', 'definitivo', 'S')`);
  }
});

describe('CSV', () => {
  test('RFC 4180 con BOM, CRLF, comillas y protección contra fórmulas; los números negativos no se tocan', () => {
    const csv = toCsv([{ key: 'a' }, { key: 'b' }], [{ a: '=SUMA(1)', b: -0.5 }, { a: 'con "comillas", y coma', b: null }]);
    expect(csv).toBe('﻿a,b\r\n\'=SUMA(1),-0.5\r\n"con ""comillas"", y coma",\r\n');
  });
});

describe('conjuntos de datos', () => {
  test('solo lo publicado: ni compromisos en revisión ni indicadores sin publicar', async () => {
    const c = await datasetById('compromisos')!.load(db, SITE);
    expect(c.map((r) => r['codigo'])).toEqual(['PP-VIV-9001']);
    expect(c[0]).toMatchObject({ partidos: 'PP', area: 'Vivienda', url: `${SITE}/compromisos/PP-VIV-9001` });
    expect((await datasetById('declaraciones')!.load(db, SITE)).map((r) => r['codigo_compromiso'])).toEqual(['PP-VIV-9001']);
    expect((await datasetById('indicadores')!.load(db, SITE)).map((r) => r['id'])).toEqual(['ind-pub']);
    expect((await datasetById('observaciones')!.load(db, SITE)).map((r) => [r['indicador'], r['valor']])).toEqual([['ind-pub', -0.5]]);
  });
  test('nunca exporta datos de usuarios internos', async () => {
    for (const d of DATASETS) {
      const text = toCsv(d.columns, await d.load(db, SITE)) + toJson(d, await d.load(db, SITE), '2026-12-01T00:00:00Z', SITE);
      expect(text, d.id).not.toMatch(/u-secreto|persona@test/);
    }
  });
  test('cada conjunto declara su licencia y describe todas sus columnas; el JSON lleva metadatos', async () => {
    for (const d of DATASETS) {
      expect(d.license.length, d.id).toBeGreaterThan(20);
      for (const c of d.columns) expect(c.label.length, `${d.id}.${c.key}`).toBeGreaterThan(3);
    }
    const d = datasetById('compromisos')!;
    const j = JSON.parse(toJson(d, await d.load(db, SITE), '2026-12-01T00:00:00Z', SITE));
    expect(j.metadatos).toMatchObject({ conjunto: 'compromisos', filas: 1, url: `${SITE}/datos` });
    expect(Object.keys(j.datos[0])).toEqual(d.columns.map((c) => c.key));
  });
});
