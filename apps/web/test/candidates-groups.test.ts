// Limpieza de duplicados en la bandeja (Fase 14): una medida con todas sus declaraciones. Datos FICTICIOS, solo aquí.
import { beforeAll, describe, expect, test } from 'vitest';
import { FakeD1 } from './d1-sqlite.ts';
import { cleanupSummary, groupCandidates, groupOf, loadCandidates } from '../src/lib/candidates-review.ts';
import { performAction } from '../src/lib/admin-actions.ts';
import type { AdminUser } from '../src/lib/admin-auth.ts';

const d1 = new FakeD1();
const db = d1.asD1();
const x = (sql: string) => d1.raw.exec(sql);
const rev: AdminUser = { id: 'u-rev', email: 'rev@test.invalid', name: 'Revisor', role: 'revisor' };
const id = (n: number) => `cand-pp-${String(n).padStart(16, '0')}`;
const act = (accion: string, n: number, nota = '') => performAction(db, rev, { accion, objetivo: id(n), nota, extra: {} });
const hash = 'c'.repeat(64);

beforeAll(() => {
  x(`INSERT INTO users (id, email, name, role) VALUES ('u-rev', 'rev@test.invalid', 'Revisor', 'revisor'), ('u-ed', 'ed@test.invalid', 'Editora', 'editor')`);
  x(`INSERT INTO evidences (id, kind, original_url, title, accessed_at, sha256, created_by, approved_by, approved_at)
     VALUES ('ev', 'programa_electoral', 'https://example.invalid/p.pdf', 'Programa ficticio', '2026-11-30', '${hash}', 'u-ed', 'u-ed', '2026-11-30')`);
  x(`INSERT INTO commitments (id, public_code, origin, normalized_text, category_id, commitment_type, created_by, workflow_status)
     VALUES ('pp-viv-9001', 'PP-VIV-9001', 'individual', 'Compromiso ficticio', 'vivienda', 'cuantitativo', 'u-ed', 'en_revision')`);
  const rows: [number, string, string, number, string | null, number, string | null][] = [
    // medida 5: desarrollo + título en mayúsculas + intención
    [1, 'promesa_explicita', 'Construiremos viviendas ficticias en todo el país.', 10, '5', 0.8, null],
    [2, 'promesa_explicita', 'CONSTRUIREMOS MÁS VIVIENDAS FICTICIAS.', 10, '5', 0.6, null],
    [3, 'intencion_politica', 'Impulsaremos la colaboración ficticia.', 10, '5', 0.3, null],
    // medida 9 en otra página, enlazada como repetición de la 1 (lo hace el script de carga)
    [4, 'promesa_explicita', 'Construiremos viviendas ficticias en todo el país y más.', 30, '9', 0.6, null],
    // medida 7 que coincide con un compromiso ya registrado
    [5, 'promesa_explicita', 'Aprobaremos la ley ficticia de vivienda.', 12, '7', 0.7, 'pp-viv-9001'],
    // frases sueltas (introducción): cada una es su propio grupo
    [6, 'promesa_explicita', 'Recuperaremos la ambición ficticia.', 2, null, 0.4, null],
    [7, 'promesa_explicita', 'Haremos un país ficticio mejor.', 2, null, 0.4, null],
  ];
  for (const [n, kind, quote, page, measure, conf, dup] of rows) {
    x(`INSERT INTO candidates (id, proposed_kind, quote_text, party_id, category_id, extracted_by, evidence_id, page_number, measure, confidence, possible_duplicate_of)
       VALUES ('${id(n)}', '${kind}', '${quote}', 'pp', 'vivienda', 'regla', 'ev', ${page}, ${measure ? `'${measure}'` : 'NULL'}, ${conf}, ${dup ? `'${dup}'` : 'NULL'})`);
  }
  x(`UPDATE candidates SET duplicate_of_candidate = '${id(1)}' WHERE id = '${id(4)}'`);
});

describe('agrupación por medida', () => {
  test('una medida con todas sus frases; el título en mayúsculas es la principal; la repetición de otra página se une', async () => {
    const groups = groupCandidates(await loadCandidates(db, 'pendiente'));
    const g = groupOf(groups, id(1))!;
    expect(g.items.map((r) => r.id).sort()).toEqual([id(1), id(2), id(3), id(4)]);
    expect(g.headline.id).toBe(id(2));
    expect(g.merged).toBe(true);
    expect(g.pages).toEqual([10, 30]);
    expect(groupOf(groups, id(5))!.existingCodes).toEqual(['PP-VIV-9001']);
    expect(groupOf(groups, id(6))).not.toBe(groupOf(groups, id(7)));
    expect(cleanupSummary(groups)).toEqual({ sentences: 7, measures: 2, loose: 2, merged: 1, existing: 1 });
  });
});

describe('acciones por medida', () => {
  test('separar una repetición mal agrupada', async () => {
    expect((await act('separar_repeticion', 4)).ok).toBe(true);
    const groups = groupCandidates(await loadCandidates(db, 'pendiente'));
    expect(groupOf(groups, id(4))).not.toBe(groupOf(groups, id(1)));
    x(`UPDATE candidates SET duplicate_of_candidate = '${id(1)}' WHERE id = '${id(4)}'`); // se vuelve a enlazar para la prueba siguiente
  });
  test('aceptar como una sola medida: principal aceptada, demás frases como declaraciones, intención descartada', async () => {
    expect((await act('aceptar_medida', 2)).ok).toBe(true);
    const rows = d1.raw.prepare(`SELECT id, status, duplicate_of_candidate AS d FROM candidates WHERE id IN ('${id(1)}','${id(2)}','${id(3)}','${id(4)}')`).all() as { id: string; status: string; d: string | null }[];
    expect(Object.fromEntries(rows.map((r) => [r.id, [r.status, r.d]]))).toEqual({
      [id(2)]: ['aceptado', null],
      [id(1)]: ['duplicado', id(2)],
      [id(4)]: ['duplicado', id(2)],
      [id(3)]: ['rechazado', null],
    });
  });
  test('medida ya registrada: se guarda como otra declaración de ese compromiso', async () => {
    expect((await act('declaracion_existente', 5)).ok).toBe(true);
    expect(d1.raw.prepare(`SELECT status, possible_duplicate_of AS p, review_note AS n FROM candidates WHERE id = '${id(5)}'`).get()).toEqual({
      status: 'duplicado', p: 'pp-viv-9001', n: 'Otra declaración de PP-VIV-9001',
    });
  });
  test('rechazar una medida exige motivo; una medida revisada no se vuelve a revisar', async () => {
    expect(await act('rechazar_medida', 6)).toMatchObject({ ok: false });
    expect((await act('rechazar_medida', 6, 'Es una frase de introducción')).ok).toBe(true);
    expect(await act('aceptar_medida', 6)).toMatchObject({ ok: false, message: 'Esa medida ya estaba revisada.' });
  });
  test('todo queda en el historial', () => {
    const log = (d1.raw.prepare(`SELECT action FROM audit_log WHERE entity = 'candidates' ORDER BY id`).all() as { action: string }[]).map((r) => r.action);
    expect(log).toEqual(['separar_repeticion', 'aceptar_medida', 'declaracion_existente', 'rechazar_medida']);
  });
});
