// Pruebas de la bandeja de candidatos (Fase 14) con la base de datos real en SQLite. Datos FICTICIOS, solo aquí.
import { beforeAll, describe, expect, test } from 'vitest';
import { FakeD1 } from './d1-sqlite.ts';
import { areaOrder, areaSummary, groupCandidates, groupsForArea, loadCandidates } from '../src/lib/candidates-review.ts';
import { performAction } from '../src/lib/admin-actions.ts';
import type { AdminUser } from '../src/lib/admin-auth.ts';

const d1 = new FakeD1();
const db = d1.asD1();
const x = (sql: string) => d1.raw.exec(sql);
const revisor: AdminUser = { id: 'u-rev', email: 'rev@test.invalid', name: 'Revisor', role: 'revisor' };
const id = (n: number) => `cand-pp-${String(n).padStart(16, '0')}`;

beforeAll(() => {
  x(`INSERT INTO users (id, email, name, role) VALUES ('u-rev', 'rev@test.invalid', 'Revisor', 'revisor'), ('u-ed', 'ed@test.invalid', 'Editora', 'editor')`);
  x(`INSERT INTO evidences (id, kind, original_url, title, accessed_at, sha256, created_by, approved_by, approved_at)
     VALUES ('ev', 'programa_electoral', 'https://example.invalid/p.pdf', 'Programa ficticio', '2026-11-30', '${'c'.repeat(64)}', 'u-ed', 'u-ed', '2026-11-30')`);
  const rows: [number, string, string | null, number, string, number][] = [
    [1, 'promesa_explicita', 'vivienda', 10, '5', 0.6], [2, 'intencion_politica', 'vivienda', 10, '5', 0.3],
    [3, 'promesa_explicita', 'pensiones', 12, '7', 0.85], [4, 'promesa_explicita', null, 3, '1', 0.4],
  ];
  for (const [n, kind, cat, page, m, conf] of rows) {
    x(`INSERT INTO candidates (id, proposed_kind, quote_text, party_id, category_id, extracted_by, evidence_id, page_number, measure, confidence)
       VALUES ('${id(n)}', '${kind}', 'Frase ficticia ${n}', 'pp', ${cat ? `'${cat}'` : 'NULL'}, 'regla', 'ev', ${page}, '${m}', ${conf})`);
  }
});

describe('bandeja de candidatos', () => {
  test('agrupa por medida, con enlace a la página del documento; intenciones al final del grupo', async () => {
    const groups = groupCandidates(await loadCandidates(db, 'pendiente'));
    const g = groups.find((y) => y.measure === '5')!;
    expect(g.items.map((i) => i.id)).toEqual([id(1), id(2)]);
    expect(g.pdfUrl).toBe('https://example.invalid/p.pdf#page=10');
    expect(g.categoryId).toBe('vivienda');
  });
  test('áreas en el orden del CIS y después el resto; «sin área» al final', async () => {
    const groups = groupCandidates(await loadCandidates(db, 'pendiente'));
    const order = areaOrder(['vivienda', 'pensiones'], ['economia', 'pensiones', 'vivienda']);
    expect(areaSummary(groups, order).map((s) => s.categoryId)).toEqual(['vivienda', 'pensiones', 'sin-area']);
    expect(groupsForArea(groups, 'sin-area')).toHaveLength(1);
  });
  test('un revisor acepta; rechazar exige motivo; una revisión no se repite', async () => {
    expect((await performAction(db, revisor, { accion: 'aceptar_candidato', objetivo: id(3), nota: '', extra: {} })).ok).toBe(true);
    expect(await performAction(db, revisor, { accion: 'rechazar_candidato', objetivo: id(2), nota: '', extra: {} })).toMatchObject({ ok: false });
    expect((await performAction(db, revisor, { accion: 'rechazar_candidato', objetivo: id(2), nota: 'Es una intención', extra: {} })).ok).toBe(true);
    expect(await performAction(db, revisor, { accion: 'rechazar_candidato', objetivo: id(3), nota: 'Cambio de idea', extra: {} })).toMatchObject({ ok: false, message: 'Ese candidato ya estaba revisado.' });
    expect(await performAction(db, revisor, { accion: 'aceptar_candidato', objetivo: 'cand-x', nota: '', extra: {} })).toMatchObject({ ok: false });
    expect((await loadCandidates(db, 'aceptado')).map((c) => c.id)).toEqual([id(3)]);
    const log = d1.raw.prepare(`SELECT action, entity_id FROM audit_log WHERE entity = 'candidates' ORDER BY id`).all();
    expect(log).toEqual([{ action: 'candidato_aceptado', entity_id: id(3) }, { action: 'candidato_rechazado', entity_id: id(2) }]);
  });
});
