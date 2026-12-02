// Pruebas de las reglas de la base de datos.
// Se ejecutan con:  npm test   (Vitest)
// Usan SQLite en memoria (motor equivalente a Cloudflare D1). Los datos de prueba solo existen aquí.

import { test, describe, beforeEach } from 'vitest';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIGRATIONS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'migrations');

function freshDb() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  for (const file of readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort()) {
    db.exec(readFileSync(join(MIGRATIONS_DIR, file), 'utf8'));
  }
  return db;
}

const run = (db, sql, ...params) => db.prepare(sql).run(...params);
const get = (db, sql, ...params) => db.prepare(sql).get(...params);
const all = (db, sql, ...params) => db.prepare(sql).all(...params);
const rejects = (fn, pattern) => assert.throws(fn, pattern);

// ── Datos de prueba (ficticios, solo para tests) ──
function seedUsers(db) {
  run(db, `INSERT INTO users (id, email, name, role) VALUES ('u-editor', 'editor@test.invalid', 'Editora Prueba', 'editor')`);
  run(db, `INSERT INTO users (id, email, name, role) VALUES ('u-revisor', 'revisor@test.invalid', 'Revisor Prueba', 'revisor')`);
  run(db, `INSERT INTO users (id, email, name, role, active) VALUES ('u-inactivo', 'baja@test.invalid', 'Editor Baja', 'editor', 0)`);
}

function newCommitment(db, id, parties = ['pp'], origin = 'individual') {
  run(db, `INSERT INTO commitments (id, public_code, origin, normalized_text, category_id, commitment_type, created_by, workflow_status)
           VALUES (?, ?, ?, 'Texto de prueba', 'vivienda', 'cuantitativo', 'u-revisor', 'en_revision')`, id, `TEST-${id}`, origin);
  for (const p of parties) run(db, `INSERT INTO commitment_parties (commitment_id, party_id) VALUES (?, ?)`, id, p);
}

function newEvidence(db, id) {
  run(db, `INSERT INTO evidences (id, kind, original_url, accessed_at, created_by, approved_by, approved_at)
           VALUES (?, 'programa_electoral', 'https://example.invalid/doc.pdf', '2026-11-30', 'u-revisor', 'u-editor', '2026-11-30')`, id);
}

function newStatement(db, id, commitmentId, party, { approved = true, verification = 'verificado', kind = 'promesa_explicita', evidence = 'ev-1', page = 12 } = {}) {
  run(db, `INSERT INTO statements (id, commitment_id, party_id, quote_text, statement_kind, evidence_id, extracted_by,
                                   verification_status, created_by, approved_by, approved_at, page_number)
           VALUES (?, ?, ?, 'Cita de prueba', ?, ?, 'humano', ?, 'u-revisor', ?, ?, ?)`,
      id, commitmentId, party, kind, evidence, verification, approved ? 'u-editor' : null, approved ? '2026-11-30' : null, page);
}

/** Toma de posesión FICTICIA (necesaria desde 0022 para evaluar con un estado distinto de «no evaluable»). */
function inauguration(db, date = '2020-01-15') {
  run(db, `INSERT INTO legislatures (id, number) VALUES ('L-PRUEBA', 99)`);
  run(db, `UPDATE settings SET value = 'L-PRUEBA' WHERE key = 'legislatura_referencia'`);
  run(db, `INSERT INTO legislature_events (id, legislature_id, kind, event_date, status, description, source_title, source_url, approved_by, approved_at)
           VALUES ('toma-prueba', 'L-PRUEBA', 'toma_posesion', ?, 'ocurrido', 'Toma de posesión ficticia', 'Fuente ficticia de prueba', 'https://example.invalid/boe', 'u-editor', '2020-01-15')`, date);
}

function approve(db, id) {
  run(db, `UPDATE commitments SET workflow_status = 'aprobado', approved_by = 'u-editor', approved_at = '2026-11-30', updated_by = 'u-editor' WHERE id = ?`, id);
}
function publish(db, id) {
  run(db, `UPDATE commitments SET workflow_status = 'publicado', published_at = '2026-11-30', updated_by = 'u-editor' WHERE id = ?`, id);
}

// ─────────────────────────────────────────────────────────────

describe('Migraciones y datos base', () => {
  test('todas las migraciones se aplican sin errores en una base vacía', () => {
    assert.doesNotThrow(() => freshDb());
  });

  test('26 categorías en el orden del encargo', () => {
    const db = freshDb();
    const cats = all(db, 'SELECT position, name FROM categories ORDER BY position');
    assert.equal(cats.length, 26);
    assert.equal(cats[0].name, 'Economía');
    assert.equal(cats[25].name, 'Otros asuntos');
  });

  test('solo se cargan PP y VOX; ningún compromiso, legislatura ni cifra', () => {
    const db = freshDb();
    assert.deepEqual(all(db, 'SELECT id FROM parties ORDER BY id').map((r) => r.id), ['pp', 'vox']);
    for (const t of ['commitments', 'legislatures', 'governments', 'observations', 'indicators', 'evaluations']) {
      assert.equal(get(db, `SELECT COUNT(*) AS n FROM ${t}`).n, 0, `${t} debe estar vacía`);
    }
  });

  test('la IA está desactivada y sin presupuesto por defecto', () => {
    const db = freshDb();
    assert.equal(get(db, `SELECT value FROM settings WHERE key = 'ia_activada'`).value, '0');
    assert.equal(get(db, `SELECT value FROM settings WHERE key = 'ia_tope_mensual_eur'`).value, '0');
  });

  test('sin compromisos publicados, el recuento de inicio está vacío (estado vacío, no ceros inventados)', () => {
    const db = freshDb();
    assert.equal(all(db, 'SELECT * FROM v_public_counts_by_party').length, 0);
  });
});

describe('Flujo de publicación de compromisos', () => {
  let db;
  beforeEach(() => { db = freshDb(); seedUsers(db); newEvidence(db, 'ev-1'); });

  test('no se puede crear un compromiso directamente como publicado', () => {
    rejects(() => run(db, `INSERT INTO commitments (id, public_code, origin, normalized_text, category_id, commitment_type, created_by, workflow_status, approved_by, approved_at, published_at)
                          VALUES ('c', 'X', 'individual', 't', 'vivienda', 'legislativo', 'system:ia', 'publicado', 'u-editor', 'x', 'x')`), /revisión/);
  });

  test('no se puede aprobar sin aprobador (CHECK)', () => {
    newCommitment(db, 'c1');
    rejects(() => run(db, `UPDATE commitments SET workflow_status = 'aprobado' WHERE id = 'c1'`), /CHECK/);
  });

  test('un revisor no puede aprobar', () => {
    newCommitment(db, 'c1');
    rejects(() => run(db, `UPDATE commitments SET workflow_status = 'aprobado', approved_by = 'u-revisor', approved_at = 'x' WHERE id = 'c1'`), /editor o administrador/);
  });

  test('un editor dado de baja no puede aprobar', () => {
    newCommitment(db, 'c1');
    rejects(() => run(db, `UPDATE commitments SET workflow_status = 'aprobado', approved_by = 'u-inactivo', approved_at = 'x' WHERE id = 'c1'`), /editor o administrador/);
  });

  test('el sistema (no es un usuario) no puede aprobar', () => {
    newCommitment(db, 'c1');
    rejects(() => run(db, `UPDATE commitments SET workflow_status = 'aprobado', approved_by = 'system:ia', approved_at = 'x' WHERE id = 'c1'`));
  });

  test('no se publica sin pasar por aprobado', () => {
    newCommitment(db, 'c1');
    rejects(() => run(db, `UPDATE commitments SET workflow_status = 'publicado', approved_by = 'u-editor', approved_at = 'x', published_at = 'x' WHERE id = 'c1'`), /aprobado/);
  });

  test('no se publica sin declaración aprobada con evidencia', () => {
    newCommitment(db, 'c1');
    approve(db, 'c1');
    rejects(() => publish(db, 'c1'), /declaración propia/);
  });

  test('una declaración pendiente de fuente primaria no basta para publicar', () => {
    newCommitment(db, 'c1');
    newStatement(db, 's1', 'c1', 'pp', { verification: 'pendiente_fuente_primaria' });
    approve(db, 'c1');
    rejects(() => publish(db, 'c1'), /declaración propia/);
  });

  test('una opinión o intención no basta para publicar un compromiso', () => {
    newCommitment(db, 'c1');
    newStatement(db, 's1', 'c1', 'pp', { kind: 'intencion_politica' });
    approve(db, 'c1');
    rejects(() => publish(db, 'c1'), /declaración propia/);
  });

  test('camino completo correcto: aparece en la web pública y queda historial', () => {
    newCommitment(db, 'c1');
    newStatement(db, 's1', 'c1', 'pp');
    approve(db, 'c1');
    publish(db, 'c1');
    assert.equal(all(db, 'SELECT id FROM v_public_commitments').length, 1);
    assert.equal(all(db, 'SELECT id FROM v_public_statements').length, 1);
    assert.equal(all(db, 'SELECT id FROM v_public_evidences').length, 1);
    const counts = all(db, 'SELECT acronym, total FROM v_public_counts_by_party');
    assert.deepEqual(counts.map((r) => ({ ...r })), [{ acronym: 'PP', total: 1 }]);
    assert.equal(get(db, `SELECT COUNT(*) AS n FROM commitment_history WHERE commitment_id = 'c1'`).n, 2);
  });

  test('un candidato o compromiso en revisión no aparece en la web pública', () => {
    newCommitment(db, 'c1');
    assert.equal(all(db, 'SELECT id FROM v_public_commitments').length, 0);
  });

  test('los compromisos no se borran; se archivan con motivo', () => {
    newCommitment(db, 'c1');
    rejects(() => run(db, `DELETE FROM commitments WHERE id = 'c1'`), /archivan/);
    rejects(() => run(db, `UPDATE commitments SET workflow_status = 'archivado', archived_at = 'x' WHERE id = 'c1'`), /CHECK/);
    run(db, `UPDATE commitments SET workflow_status = 'archivado', archived_at = 'x', archive_reason = 'Duplicado' WHERE id = 'c1'`);
  });

  test('el historial no se puede alterar', () => {
    newCommitment(db, 'c1');
    run(db, `UPDATE commitments SET objective = 'nuevo' WHERE id = 'c1'`);
    rejects(() => run(db, `DELETE FROM commitment_history`), /historial/);
    rejects(() => run(db, `UPDATE commitment_history SET changed_by = 'x'`), /historial/);
  });
});

describe('Atribución por partido (PP y VOX independientes)', () => {
  let db;
  beforeEach(() => { db = freshDb(); seedUsers(db); newEvidence(db, 'ev-1'); });

  test('no se puede vincular una declaración de VOX a un compromiso solo del PP', () => {
    newCommitment(db, 'c1', ['pp']);
    rejects(() => newStatement(db, 's1', 'c1', 'vox'), /no es responsable/);
  });

  test('un compromiso compartido necesita declaración propia de cada partido', () => {
    newCommitment(db, 'c1', ['pp', 'vox'], 'compartido');
    newStatement(db, 's1', 'c1', 'pp');
    approve(db, 'c1');
    rejects(() => publish(db, 'c1'), /Cada partido/);
    newStatement(db, 's2', 'c1', 'vox');
    publish(db, 'c1');
    const counts = all(db, 'SELECT acronym FROM v_public_counts_by_party ORDER BY acronym').map((r) => r.acronym);
    assert.deepEqual(counts, ['PP', 'VOX']);
  });

  test('no se puede quitar un partido que tiene declaraciones en el compromiso', () => {
    newCommitment(db, 'c1', ['pp']);
    newStatement(db, 's1', 'c1', 'pp');
    rejects(() => run(db, `DELETE FROM commitment_parties WHERE commitment_id = 'c1' AND party_id = 'pp'`), /declaraciones vinculadas/);
  });

  test('un compromiso condicionado exige registrar la condición', () => {
    newCommitment(db, 'c1');
    rejects(() => newStatement(db, 's1', 'c1', 'pp', { kind: 'compromiso_condicionado' }), /CHECK/);
  });
});

describe('Compromisos: localización de citas y cambios tras publicar (0009)', () => {
  let db;
  beforeEach(() => { db = freshDb(); seedUsers(db); newEvidence(db, 'ev-1'); });

  test('una cita verificada de un programa electoral exige la página', () => {
    newCommitment(db, 'c1');
    rejects(() => newStatement(db, 's1', 'c1', 'pp', { page: null }), /indicar la página/);
  });

  test('no se publica si la evidencia de una declaración no está aprobada', () => {
    run(db, `INSERT INTO evidences (id, kind, original_url, accessed_at, created_by) VALUES ('ev-sin', 'programa_electoral', 'https://example.invalid/b.pdf', '2026-11-30', 'u-revisor')`);
    newCommitment(db, 'c1');
    newStatement(db, 's1', 'c1', 'pp', { evidence: 'ev-sin' });
    approve(db, 'c1');
    rejects(() => publish(db, 'c1'), /evidencia no está aprobada/);
  });

  test('un compromiso publicado solo cambia con una corrección pública registrada', () => {
    newCommitment(db, 'c1');
    newStatement(db, 's1', 'c1', 'pp');
    approve(db, 'c1');
    publish(db, 'c1');
    rejects(() => run(db, `UPDATE commitments SET normalized_text = 'Otro texto' WHERE id = 'c1'`), /corrección pública/);
    run(db, `INSERT INTO corrections (id, entity, entity_id, what_was, what_is, reason, approved_by) VALUES ('k1', 'commitments', 'c1', 'Texto de prueba', 'Otro texto', 'Error de transcripción', 'u-editor')`);
    run(db, `UPDATE commitments SET normalized_text = 'Otro texto', updated_by = 'u-editor' WHERE id = 'c1'`);
    assert.equal(get(db, `SELECT normalized_text FROM commitments WHERE id = 'c1'`).normalized_text, 'Otro texto');
  });
});

describe('Evidencias', () => {
  let db;
  beforeEach(() => { db = freshDb(); seedUsers(db); newEvidence(db, 'ev-1'); });

  test('la URL original no se puede sustituir', () => {
    rejects(() => run(db, `UPDATE evidences SET original_url = 'https://otra.invalid' WHERE id = 'ev-1'`), /no se pueden cambiar/);
  });

  test('un enlace caído se marca como no disponible (permitido)', () => {
    run(db, `UPDATE evidences SET link_status = 'no_disponible', last_link_check_at = '2026-12-01' WHERE id = 'ev-1'`);
    assert.equal(get(db, `SELECT link_status FROM evidences WHERE id = 'ev-1'`).link_status, 'no_disponible');
  });

  test('una evidencia aprobada no se borra', () => {
    rejects(() => run(db, `DELETE FROM evidences WHERE id = 'ev-1'`), /no se borra/);
  });

  test('la huella SHA-256 debe tener formato válido', () => {
    rejects(() => run(db, `UPDATE evidences SET sha256 = 'abc' WHERE id = 'ev-1'`), /CHECK/);
  });
});

describe('Observaciones estadísticas (históricos inmutables)', () => {
  let db;
  beforeEach(() => {
    db = freshDb();
    seedUsers(db);
    run(db, `INSERT INTO indicators (id, name, definition, organism, connector, unit, periodicity, approved_by, approved_at)
             VALUES ('ind', 'Indicador de prueba', 'Def', 'INE', 'ine', '%', 'mensual', 'u-editor', '2026-11-30')`);
    run(db, `INSERT INTO observations (id, indicator_id, period, period_start, period_end, value_original, value_numeric, unit, data_status, source_series_code)
             VALUES ('o1', 'ind', '2026-10', '2026-10-01', '2026-10-31', '1,0', 1.0, '%', 'provisional', 'SERIE-TEST')`);
  });

  test('no se capturan datos de un indicador sin ficha aprobada', () => {
    run(db, `INSERT INTO indicators (id, name, definition, organism, connector, unit, periodicity)
             VALUES ('sin-ficha', 'Sin aprobar', 'Def', 'INE', 'ine', '%', 'mensual')`);
    rejects(() => run(db, `INSERT INTO observations (id, indicator_id, period, period_start, period_end, value_original, unit, source_series_code)
                          VALUES ('x', 'sin-ficha', '2026-10', '2026-10-01', '2026-10-31', '1', '%', 'S')`), /sin ficha aprobada/);
  });

  test('si cambia una ficha aprobada, hay que anular su aprobación en el mismo cambio', () => {
    rejects(() => run(db, `UPDATE indicators SET definition = 'Otra definición' WHERE id = 'ind'`), /volver a aprobarla/);
    run(db, `UPDATE indicators SET definition = 'Otra definición', approved_by = NULL, approved_at = NULL, published_at = NULL WHERE id = 'ind'`);
    assert.equal(get(db, `SELECT approved_at FROM indicators WHERE id = 'ind'`).approved_at, null);
  });

  test('activar/desactivar o anotar la próxima publicación no anula la aprobación', () => {
    run(db, `UPDATE indicators SET active = 0, next_expected_release = '2026-12-12' WHERE id = 'ind'`);
    assert.equal(get(db, `SELECT approved_by FROM indicators WHERE id = 'ind'`).approved_by, 'u-editor');
  });

  test('no se pueden modificar ni borrar', () => {
    rejects(() => run(db, `UPDATE observations SET value_numeric = 9 WHERE id = 'o1'`), /inmutables/);
    rejects(() => run(db, `DELETE FROM observations WHERE id = 'o1'`), /no se borran/);
  });

  test('una revisión del organismo crea una fila nueva y pasa a ser el valor vigente', () => {
    run(db, `INSERT INTO observations (id, indicator_id, period, period_start, period_end, value_original, value_numeric, unit, data_status, source_series_code, revision_of, captured_at)
             VALUES ('o2', 'ind', '2026-10', '2026-10-01', '2026-10-31', '1,2', 1.2, '%', 'definitivo', 'SERIE-TEST', 'o1', '2099-01-01T00:00:00Z')`);
    const cur = get(db, `SELECT id, value_numeric, revision_count FROM v_observations_current WHERE indicator_id = 'ind' AND period = '2026-10'`);
    assert.equal(cur.id, 'o2');
    assert.equal(cur.revision_count, 2);
    assert.equal(get(db, 'SELECT COUNT(*) AS n FROM observations').n, 2);
  });

  test('la revisión es el valor vigente aunque se capture en el mismo instante', () => {
    run(db, `INSERT INTO observations (id, indicator_id, period, period_start, period_end, value_original, value_numeric, unit, data_status, source_series_code, revision_of, captured_at)
             VALUES ('a-revision', 'ind', '2026-10', '2026-10-01', '2026-10-31', '1,5', 1.5, '%', 'definitivo', 'SERIE-TEST', 'o1', (SELECT captured_at FROM observations WHERE id = 'o1'))`);
    assert.equal(get(db, `SELECT id FROM v_observations_current WHERE period = '2026-10'`).id, 'a-revision');
  });

  test('una revisión debe ser del mismo indicador y periodo', () => {
    rejects(() => run(db, `INSERT INTO observations (id, indicator_id, period, period_start, period_end, value_original, unit, source_series_code, revision_of)
                          VALUES ('o3', 'ind', '2026-11', '2026-11-01', '2026-11-30', '2', '%', 'SERIE-TEST', 'o1')`), /mismo indicador/);
  });

  test('capturar dos veces el mismo dato no lo duplica', () => {
    rejects(() => run(db, `INSERT INTO observations (id, indicator_id, period, period_start, period_end, value_original, value_numeric, unit, data_status, source_series_code)
                          VALUES ('o4', 'ind', '2026-10', '2026-10-01', '2026-10-31', '1,0', 1.0, '%', 'provisional', 'SERIE-TEST')`), /UNIQUE/);
  });

  test('el formato de periodo se valida', () => {
    for (const ok of ['2026', '2026-Q3', '2026-S1', '2026-01', '2026-01-15']) {
      run(db, `INSERT INTO observations (id, indicator_id, period, period_start, period_end, value_original, unit, source_series_code)
               VALUES (?, 'ind', ?, '2026-01-01', '2026-12-31', 'x', '%', ?)`, `ok-${ok}`, ok, `S-${ok}`);
    }
    for (const bad of ['26-10', '2026/10', '2026-Q5', 'octubre']) {
      rejects(() => run(db, `INSERT INTO observations (id, indicator_id, period, period_start, period_end, value_original, unit, source_series_code)
                            VALUES (?, 'ind', ?, '2026-01-01', '2026-12-31', 'x', '%', 'S')`, `bad-${bad}`, bad), /CHECK/);
    }
  });

  test('un indicador no se publica sin aprobación, fuente y ficha metodológica', () => {
    rejects(() => run(db, `UPDATE indicators SET published_at = '2026-11-30' WHERE id = 'ind'`), /CHECK/);
  });
});

describe('Metodologías y evaluaciones', () => {
  let db;
  beforeEach(() => {
    db = freshDb(); seedUsers(db);
    newCommitment(db, 'c1');
    run(db, `INSERT INTO methodologies (id, commitment_id, version, commitment_type, description_plain, created_by)
             VALUES ('m1', 'c1', 1, 'cuantitativo', 'Explicación en lenguaje claro', 'u-revisor')`);
    inauguration(db);
  });

  const insertEval = (id, status, extra = '') => run(db,
    `INSERT INTO evaluations (id, commitment_id, methodology_id, status, justification, evaluated_by ${extra ? ', progress_pct' : ''})
     VALUES (?, 'c1', 'm1', ?, 'Justificación', 'system:motor' ${extra ? ', ' + extra : ''})`, id, status);

  test('no se evalúa sin metodología aprobada', () => {
    rejects(() => insertEval('e1', 'sin_avances_acreditados'), /metodología aprobada/);
  });

  test('un revisor no puede aprobar metodologías', () => {
    rejects(() => run(db, `INSERT INTO methodology_approvals (methodology_id, approved_by) VALUES ('m1', 'u-revisor')`), /editor o administrador/);
  });

  test('una metodología aprobada no se edita', () => {
    run(db, `INSERT INTO methodology_approvals (methodology_id, approved_by) VALUES ('m1', 'u-editor')`);
    rejects(() => run(db, `UPDATE methodologies SET description_plain = 'otra' WHERE id = 'm1'`), /versión nueva/);
  });

  test('nunca un porcentaje sin datos completos (no se asigna 0 % por falta de datos)', () => {
    run(db, `INSERT INTO methodology_approvals (methodology_id, approved_by) VALUES ('m1', 'u-editor')`);
    rejects(() => insertEval('e1', 'sin_avances_acreditados', '0'), /CHECK/);
  });

  test('el estado del compromiso solo cambia mediante una evaluación aprobada', () => {
    rejects(() => run(db, `UPDATE commitments SET evaluation_status = 'incumplido' WHERE id = 'c1'`), /evaluación aprobada/);
    run(db, `INSERT INTO methodology_approvals (methodology_id, approved_by) VALUES ('m1', 'u-editor')`);
    insertEval('e1', 'sin_avances_acreditados');
    assert.equal(get(db, `SELECT evaluation_status FROM commitments WHERE id = 'c1'`).evaluation_status, 'no_evaluable');
    run(db, `INSERT INTO evaluation_approvals (evaluation_id, approved_by) VALUES ('e1', 'u-editor')`);
    assert.equal(get(db, `SELECT evaluation_status FROM commitments WHERE id = 'c1'`).evaluation_status, 'sin_avances_acreditados');
  });

  test('las evaluaciones son inmutables', () => {
    run(db, `INSERT INTO methodology_approvals (methodology_id, approved_by) VALUES ('m1', 'u-editor')`);
    insertEval('e1', 'en_ejecucion');
    rejects(() => run(db, `UPDATE evaluations SET status = 'cumplido' WHERE id = 'e1'`), /inmutables/);
    rejects(() => run(db, `DELETE FROM evaluations WHERE id = 'e1'`), /no se borran/);
  });

  test('no se evalúa con una metodología sustituida', () => {
    run(db, `INSERT INTO methodology_approvals (methodology_id, approved_by) VALUES ('m1', 'u-editor')`);
    run(db, `INSERT INTO methodologies (id, commitment_id, version, commitment_type, description_plain, created_by)
             VALUES ('m2', 'c1', 2, 'cuantitativo', 'Versión 2', 'u-revisor')`);
    run(db, `UPDATE methodologies SET superseded_by = 'm2' WHERE id = 'm1'`);
    rejects(() => insertEval('e1', 'en_ejecucion'), /sustituida/);
  });
});

describe('Registros de solo inserción y contexto político', () => {
  let db;
  beforeEach(() => { db = freshDb(); seedUsers(db); });

  test('el registro de auditoría no se puede alterar', () => {
    run(db, `INSERT INTO audit_log (actor, action, entity, entity_id) VALUES ('u-editor', 'publicar', 'commitments', 'c1')`);
    rejects(() => run(db, `UPDATE audit_log SET actor = 'otro'`), /solo inserción/);
    rejects(() => run(db, `DELETE FROM audit_log`), /solo inserción/);
  });

  test('las correcciones públicas no se pueden alterar ni borrar', () => {
    run(db, `INSERT INTO corrections (id, entity, entity_id, what_was, what_is, reason, approved_by)
             VALUES ('k1', 'commitments', 'c1', 'antes', 'después', 'motivo', 'u-editor')`);
    rejects(() => run(db, `DELETE FROM corrections`), /no se borran/);
  });

  test('una legislatura no puede marcarse verificada sin fuente oficial', () => {
    rejects(() => run(db, `INSERT INTO legislatures (id, number, verification_status) VALUES ('L', 99, 'verificado')`), /CHECK/);
    run(db, `INSERT INTO legislatures (id, number) VALUES ('L', 99)`);
    assert.equal(get(db, `SELECT verification_status FROM legislatures WHERE id = 'L'`).verification_status, 'hipotesis');
  });

  test('un candidato generado por IA debe registrar su ejecución de IA', () => {
    rejects(() => run(db, `INSERT INTO candidates (id, proposed_kind, quote_text, extracted_by) VALUES ('k', 'opinion', 'x', 'ia')`), /CHECK/);
  });

  test('el buzón exige una explicación mínima', () => {
    rejects(() => run(db, `INSERT INTO suggestions (id, kind, body, purge_after) VALUES ('s', 'otro', 'corto', '2027-06-01')`), /CHECK/);
  });
});

// ── Fase 14: candidatos (migración 0013) ──
describe('Candidatos detectados por reglas', () => {
  let db;
  beforeEach(() => {
    db = freshDb();
    seedUsers(db);
    run(db, `INSERT INTO evidences (id, kind, original_url, title, accessed_at, sha256, created_by, approved_by, approved_at)
             VALUES ('ev-prog', 'programa_electoral', 'https://example.invalid/p.pdf', 'Programa ficticio', '2026-11-30', ?, 'u-editor', 'u-editor', '2026-11-30')`, 'c'.repeat(64));
    run(db, `INSERT INTO candidates (id, proposed_kind, quote_text, party_id, category_id, extracted_by, evidence_id, page_number, measure, confidence)
             VALUES ('cand-1', 'promesa_explicita', 'Construiremos cosas ficticias.', 'pp', 'vivienda', 'regla', 'ev-prog', 12, '30', 0.6)`);
  });
  test('se guardan con documento, página y medida, y empiezan pendientes', () => {
    const c = get(db, `SELECT status, evidence_id, page_number, measure FROM candidates WHERE id = 'cand-1'`);
    assert.deepEqual({ ...c }, { status: 'pendiente', evidence_id: 'ev-prog', page_number: 12, measure: '30' });
  });
  test('la cita es literal: no se puede editar', () => {
    rejects(() => run(db, `UPDATE candidates SET quote_text = 'Otra cosa' WHERE id = 'cand-1'`), /literal/);
  });
  test('solo revisa un usuario activo (el revisor puede)', () => {
    rejects(() => run(db, `UPDATE candidates SET status = 'aceptado', reviewed_by = 'u-inactivo', reviewed_at = '2026-12-01' WHERE id = 'cand-1'`), /usuario activo/);
    run(db, `UPDATE candidates SET status = 'aceptado', reviewed_by = 'u-revisor', reviewed_at = '2026-12-01' WHERE id = 'cand-1'`);
    assert.equal(get(db, `SELECT status FROM candidates WHERE id = 'cand-1'`).status, 'aceptado');
  });
  test('rechazar exige motivo', () => {
    rejects(() => run(db, `UPDATE candidates SET status = 'rechazado', reviewed_by = 'u-revisor', reviewed_at = '2026-12-01' WHERE id = 'cand-1'`), /motivo/);
    run(db, `UPDATE candidates SET status = 'rechazado', reviewed_by = 'u-revisor', reviewed_at = '2026-12-01', review_note = 'Es una intención' WHERE id = 'cand-1'`);
  });
  test('una revisión no se reescribe y los candidatos no se borran', () => {
    run(db, `UPDATE candidates SET status = 'aceptado', reviewed_by = 'u-revisor', reviewed_at = '2026-12-01' WHERE id = 'cand-1'`);
    rejects(() => run(db, `UPDATE candidates SET status = 'rechazado', review_note = 'Cambio de idea' WHERE id = 'cand-1'`), /ya revisado/);
    rejects(() => run(db, `DELETE FROM candidates WHERE id = 'cand-1'`), /no se borran/);
  });
});

// ── Limpieza de duplicados (migración 0014) ──
describe('Candidatos: repeticiones de una misma medida', () => {
  let db;
  beforeEach(() => {
    db = freshDb();
    seedUsers(db);
    run(db, `INSERT INTO evidences (id, kind, original_url, title, accessed_at, sha256, created_by, approved_by, approved_at)
             VALUES ('ev-prog', 'programa_electoral', 'https://example.invalid/p.pdf', 'Programa ficticio', '2026-11-30', ?, 'u-editor', 'u-editor', '2026-11-30')`, 'c'.repeat(64));
    for (const [id, party] of [['c-a', 'pp'], ['c-b', 'pp'], ['c-c', 'pp'], ['c-v', 'vox']]) {
      run(db, `INSERT INTO candidates (id, proposed_kind, quote_text, party_id, extracted_by, evidence_id, page_number, measure)
               VALUES (?, 'promesa_explicita', ?, ?, 'regla', 'ev-prog', 3, '7')`, id, `Frase ficticia ${id}`, party);
    }
  });
  test('una repetición se marca como duplicado de la principal sin necesidad de nota', () => {
    run(db, `UPDATE candidates SET status = 'duplicado', duplicate_of_candidate = 'c-a', reviewed_by = 'u-revisor', reviewed_at = '2026-12-01' WHERE id = 'c-b'`);
    assert.equal(get(db, `SELECT duplicate_of_candidate AS d FROM candidates WHERE id = 'c-b'`).d, 'c-a');
  });
  test('nunca se enlaza con un candidato de otro partido, ni consigo mismo, ni con otra repetición', () => {
    rejects(() => run(db, `UPDATE candidates SET duplicate_of_candidate = 'c-a' WHERE id = 'c-v'`), /mismo partido/);
    rejects(() => run(db, `UPDATE candidates SET duplicate_of_candidate = 'c-a' WHERE id = 'c-a'`), /mismo partido/);
    run(db, `UPDATE candidates SET duplicate_of_candidate = 'c-a' WHERE id = 'c-b'`);
    rejects(() => run(db, `UPDATE candidates SET duplicate_of_candidate = 'c-b' WHERE id = 'c-c'`), /principal no puede ser/);
  });
  test('el enlace no cambia después de revisar', () => {
    run(db, `UPDATE candidates SET status = 'duplicado', duplicate_of_candidate = 'c-a', reviewed_by = 'u-revisor', reviewed_at = '2026-12-01' WHERE id = 'c-b'`);
    rejects(() => run(db, `UPDATE candidates SET duplicate_of_candidate = 'c-c' WHERE id = 'c-b'`), /ya revisado/);
  });
});

// ── Buzón ciudadano (migración 0015) ──
describe('Buzón ciudadano', () => {
  let db;
  beforeEach(() => {
    db = freshDb();
    seedUsers(db);
    run(db, `INSERT INTO suggestions (id, kind, body, source_url, contact_email, ip_hash, purge_after)
             VALUES ('s1', 'nueva_promesa', 'Texto ficticio de una sugerencia de prueba', 'https://example.invalid/x', 'persona@test.invalid', 'hash', '2027-06-01')`);
  });
  test('el contenido no se modifica', () => {
    rejects(() => run(db, `UPDATE suggestions SET body = 'Otro texto ficticio de prueba largo' WHERE id = 's1'`), /no se modifica/);
  });
  test('los datos personales solo se borran', () => {
    rejects(() => run(db, `UPDATE suggestions SET contact_email = 'otra@test.invalid' WHERE id = 's1'`), /solo se pueden borrar/);
    run(db, `UPDATE suggestions SET contact_email = NULL, ip_hash = NULL WHERE id = 's1'`);
    assert.equal(get(db, `SELECT contact_email FROM suggestions WHERE id = 's1'`).contact_email, null);
  });
  test('moderar exige usuario activo; rechazar exige motivo; el plazo de borrado no se alarga', () => {
    rejects(() => run(db, `UPDATE suggestions SET status = 'aceptada', moderated_by = 'u-inactivo', moderated_at = '2026-12-01' WHERE id = 's1'`), /usuario activo/);
    rejects(() => run(db, `UPDATE suggestions SET status = 'spam', moderated_by = 'u-revisor', moderated_at = '2026-12-01' WHERE id = 's1'`), /motivo/);
    run(db, `UPDATE suggestions SET status = 'spam', moderated_by = 'u-revisor', moderated_at = '2026-12-01', moderation_note = 'Publicidad' WHERE id = 's1'`);
    rejects(() => run(db, `UPDATE suggestions SET purge_after = '2030-01-01' WHERE id = 's1'`), /no se puede alargar/);
  });
});

// ── Citas de dos páginas y citas publicadas (migración 0016) ──
describe('Citas publicadas', () => {
  let db;
  beforeEach(() => {
    db = freshDb();
    seedUsers(db);
    run(db, `INSERT INTO evidences (id, kind, original_url, title, accessed_at, sha256, created_by, approved_by, approved_at)
             VALUES ('ev', 'programa_electoral', 'https://example.invalid/p.pdf', 'Programa ficticio', '2026-11-30', ?, 'u-editor', 'u-editor', '2026-11-30')`, 'c'.repeat(64));
    newCommitment(db, 'cx');
    run(db, `INSERT INTO statements (id, commitment_id, party_id, quote_text, statement_kind, evidence_id, page_number, extracted_by, verification_status, created_by, approved_by, approved_at)
             VALUES ('st', 'cx', 'pp', 'Cita ficticia', 'promesa_explicita', 'ev', 42, 'humano', 'verificado', 'u-editor', 'u-editor', '2026-11-30')`);
    run(db, `UPDATE commitments SET workflow_status = 'aprobado', approved_by = 'u-editor', approved_at = '2026-11-30' WHERE id = 'cx'`);
    run(db, `UPDATE commitments SET workflow_status = 'publicado', published_at = '2026-11-30' WHERE id = 'cx'`);
  });
  test('la página final debe ser posterior a la inicial', () => {
    run(db, `INSERT INTO corrections (id, entity, entity_id, what_was, what_is, reason, approved_by) VALUES ('k0', 'statements', 'st', 'p. 42', 'p. 41', 'Prueba ficticia', 'u-editor')`);
    rejects(() => run(db, `UPDATE statements SET page_end = 41 WHERE id = 'st'`), /posterior/);
    rejects(() => run(db, `UPDATE statements SET page_end = 42 WHERE id = 'st'`), /posterior/);
  });
  test('una cita publicada no cambia sin corrección; con corrección registrada en la misma operación, sí', () => {
    rejects(() => run(db, `UPDATE statements SET page_end = 43 WHERE id = 'st'`), /corrección pública/);
    run(db, `INSERT INTO corrections (id, entity, entity_id, what_was, what_is, reason, approved_by) VALUES ('k1', 'statements', 'st', 'página 42', 'páginas 42-43', 'La cita continúa en la página 43', 'u-editor')`);
    run(db, `UPDATE statements SET page_end = 43 WHERE id = 'st'`);
    assert.equal(get(db, `SELECT public_code FROM v_public_corrections WHERE id = 'k1'`).public_code, 'TEST-cx');
  });
});

// ── Preselección de candidatos por el asistente (migración 0017, M-025/M-026) ──
describe('Candidatos: preselección', () => {
  let db;
  beforeEach(() => {
    db = freshDb();
    seedUsers(db);
    run(db, `INSERT INTO evidences (id, kind, original_url, title, accessed_at, sha256, created_by, approved_by, approved_at)
             VALUES ('ev-prog', 'programa_electoral', 'https://example.invalid/p.pdf', 'Programa ficticio', '2026-11-30', ?, 'u-editor', 'u-editor', '2026-11-30')`, 'c'.repeat(64));
    run(db, `INSERT INTO candidates (id, proposed_kind, quote_text, party_id, category_id, extracted_by, evidence_id, page_number, measure, confidence)
             VALUES ('cand-1', 'promesa_explicita', 'Construiremos cosas ficticias.', 'pp', 'vivienda', 'regla', 'ev-prog', 12, '30', 0.6)`);
    newCommitment(db, 'c-pp');
    newCommitment(db, 'c-vox', ['vox']);
  });
  const triage = (fields) => run(db, `UPDATE candidates SET ${fields} WHERE id = 'cand-1'`);
  test('una promesa clara indica su ficha, del mismo partido', () => {
    rejects(() => triage(`triage = 'clara'`), /ficha preparada/);
    rejects(() => triage(`triage = 'clara', triage_commitment = 'c-vox'`), /otro partido|no es de este partido/);
    triage(`triage = 'clara', triage_commitment = 'c-pp'`);
    assert.equal(get(db, `SELECT status FROM candidates WHERE id = 'cand-1'`).status, 'pendiente');
  });
  test('dudosa exige motivo y no va a ninguna ficha; vaga sin ficha exige motivo', () => {
    rejects(() => triage(`triage = 'dudosa'`), /motivo/);
    rejects(() => triage(`triage = 'dudosa', triage_note = 'No está claro el plazo', triage_commitment = 'c-pp'`), /ninguna ficha/);
    triage(`triage = 'dudosa', triage_note = 'No está claro el plazo'`);
    rejects(() => triage(`triage = 'vaga', triage_note = NULL`), /motivo/);
    triage(`triage = 'vaga', triage_note = NULL, triage_commitment = 'c-pp'`);
  });
  test('solo hacia fichas no publicadas, y nada cambia tras la revisión humana', () => {
    run(db, `UPDATE commitments SET workflow_status = 'rechazado' WHERE id = 'c-pp'`);
    rejects(() => triage(`triage = 'clara', triage_commitment = 'c-pp'`), /no publicadas/);
    run(db, `UPDATE candidates SET status = 'aceptado', reviewed_by = 'u-revisor', reviewed_at = '2026-12-01' WHERE id = 'cand-1'`);
    rejects(() => triage(`triage = 'dudosa', triage_note = 'Motivo ficticio'`), /ya revisado/);
  });
});

// ── «Mi criterio» del propietario (migración 0018) ──
describe('Candidatos: instrucciones del propietario', () => {
  let db;
  beforeEach(() => {
    db = freshDb();
    seedUsers(db);
    run(db, `INSERT INTO evidences (id, kind, original_url, title, accessed_at, sha256, created_by, approved_by, approved_at)
             VALUES ('ev-prog', 'programa_electoral', 'https://example.invalid/p.pdf', 'Programa ficticio', '2026-11-30', ?, 'u-editor', 'u-editor', '2026-11-30')`, 'c'.repeat(64));
    run(db, `INSERT INTO candidates (id, proposed_kind, quote_text, party_id, category_id, extracted_by, evidence_id, page_number, measure, confidence)
             VALUES ('cand-1', 'promesa_explicita', 'Construiremos cosas ficticias.', 'pp', 'vivienda', 'regla', 'ev-prog', 12, '30', 0.6)`);
  });
  test('exige usuario activo y fecha; no cambia la revisión', () => {
    rejects(() => run(db, `UPDATE candidates SET owner_note = 'Es abstracta', owner_note_by = 'u-inactivo', owner_note_at = '2026-12-01' WHERE id = 'cand-1'`), /usuario activo/);
    run(db, `UPDATE candidates SET owner_note = 'Es abstracta', owner_note_by = 'u-revisor', owner_note_at = '2026-12-01' WHERE id = 'cand-1'`);
    assert.equal(get(db, `SELECT status FROM candidates WHERE id = 'cand-1'`).status, 'pendiente');
  });
  test('no se escribe sobre un candidato ya revisado', () => {
    run(db, `UPDATE candidates SET status = 'aceptado', reviewed_by = 'u-revisor', reviewed_at = '2026-12-01' WHERE id = 'cand-1'`);
    rejects(() => run(db, `UPDATE candidates SET owner_note = 'Tarde', owner_note_by = 'u-revisor', owner_note_at = '2026-12-01' WHERE id = 'cand-1'`), /ya revisado/);
  });
});

// ── Publicación delegada y revisión posterior (migración 0019, M-028) ──
describe('Publicación delegada', () => {
  let db;
  beforeEach(() => {
    db = freshDb();
    seedUsers(db);
    run(db, `INSERT INTO evidences (id, kind, original_url, title, accessed_at, sha256, created_by, approved_by, approved_at)
             VALUES ('ev', 'programa_electoral', 'https://example.invalid/p.pdf', 'Programa ficticio', '2026-11-30', ?, 'u-editor', 'u-editor', '2026-11-30')`, 'c'.repeat(64));
    newCommitment(db, 'cx');
  });
  test('solo fichas publicadas y solo editores; pendiente hasta la revisión humana; no se borra', () => {
    rejects(() => run(db, `INSERT INTO commitment_reviews (commitment_id, kind, user_id) VALUES ('cx', 'publicacion_delegada', 'u-editor')`), /publicadas/);
    run(db, `INSERT INTO statements (id, commitment_id, party_id, quote_text, statement_kind, evidence_id, page_number, extracted_by, verification_status, created_by, approved_by, approved_at)
             VALUES ('st', 'cx', 'pp', 'Cita ficticia', 'promesa_explicita', 'ev', 4, 'regla', 'verificado', 'u-editor', 'u-editor', '2026-12-01')`);
    run(db, `UPDATE commitments SET workflow_status = 'aprobado', approved_by = 'u-editor', approved_at = '2026-12-01' WHERE id = 'cx'`);
    run(db, `UPDATE commitments SET workflow_status = 'publicado', published_at = '2026-12-01' WHERE id = 'cx'`);
    rejects(() => run(db, `INSERT INTO commitment_reviews (commitment_id, kind, user_id) VALUES ('cx', 'publicacion_delegada', 'u-revisor')`), /editor o administrador/);
    run(db, `INSERT INTO commitment_reviews (commitment_id, kind, user_id, at) VALUES ('cx', 'publicacion_delegada', 'u-editor', '2026-12-01T10:00:00.000Z')`);
    assert.equal(all(db, `SELECT * FROM v_pending_review`).length, 1);
    run(db, `INSERT INTO commitment_reviews (commitment_id, kind, user_id, at) VALUES ('cx', 'revision_humana', 'u-editor', '2026-12-02T10:00:00.000Z')`);
    assert.equal(all(db, `SELECT * FROM v_pending_review`).length, 0);
    rejects(() => run(db, `DELETE FROM commitment_reviews`), /no se borra/);
    rejects(() => run(db, `UPDATE commitment_reviews SET note = 'x'`), /no se modifica/);
  });
});

// ── Hitos de la legislatura (migración 0020) — datos FICTICIOS ──
describe('Hitos de la legislatura', () => {
  let db;
  beforeEach(() => {
    db = freshDb();
    seedUsers(db);
    run(db, `INSERT INTO legislatures (id, number) VALUES ('L-PRUEBA', 99)`);
  });
  const ins = (id, kind, status, rev = null, user = 'u-editor') => run(db,
    `INSERT INTO legislature_events (id, legislature_id, kind, event_date, status, description, source_title, source_url, revision_of, approved_by, approved_at)
     VALUES (?, 'L-PRUEBA', ?, '2030-01-15', ?, 'Hito ficticio de prueba', 'Fuente ficticia de prueba', 'https://example.invalid/x', ?, ?, '2030-01-01')`, id, kind, status, rev, user);
  test('solo editores; un registro vigente por hito; revisiones encadenadas; sin cambios ni borrados', () => {
    rejects(() => ins('a', 'elecciones', 'previsto', null, 'u-revisor'), /editor o administrador/);
    rejects(() => ins('a', 'elecciones', 'previsto', null, 'u-inactivo'), /editor o administrador/);
    ins('a', 'elecciones', 'previsto');
    rejects(() => ins('b', 'elecciones', 'ocurrido'), /revisión/);
    rejects(() => ins('b', 'toma_posesion', 'ocurrido', 'a'), /mismo hito/);
    ins('b', 'elecciones', 'ocurrido', 'a');
    rejects(() => ins('c', 'elecciones', 'ocurrido', 'a'), /ya tiene una revisión/);
    const v = all(db, `SELECT id, status FROM v_public_legislature_events`);
    assert.deepEqual(v.map((r) => [r.id, r.status]), [['b', 'ocurrido']]);
    rejects(() => run(db, `UPDATE legislature_events SET status = 'previsto'`), /no se modifican/);
    rejects(() => run(db, `DELETE FROM legislature_events`), /no se borran/);
    rejects(() => run(db, `INSERT INTO legislature_events (id, legislature_id, kind, event_date, status, description, source_title, source_url, approved_by, approved_at)
      VALUES ('d', 'L-PRUEBA', 'investidura', '2030-1-5', 'previsto', 'Hito ficticio de prueba', 'Fuente ficticia de prueba', 'https://example.invalid/x', 'u-editor', '2030-01-01')`), /CHECK/);
  });
});

// ── Tareas periódicas del propietario (migración 0021) — datos FICTICIOS ──
describe('Registro de tareas del propietario', () => {
  test('solo editores o administradores activos; no se modifica ni se borra', () => {
    const db = freshDb();
    seedUsers(db);
    rejects(() => run(db, `INSERT INTO owner_task_log (task_id, user_id) VALUES ('tarea-prueba', 'u-revisor')`), /editor o administrador/);
    rejects(() => run(db, `INSERT INTO owner_task_log (task_id, user_id) VALUES ('tarea-prueba', 'u-inactivo')`), /editor o administrador/);
    rejects(() => run(db, `INSERT INTO owner_task_log (task_id, user_id) VALUES ('Tarea Mal', 'u-editor')`), /CHECK/);
    run(db, `INSERT INTO owner_task_log (task_id, user_id, note) VALUES ('tarea-prueba', 'u-editor', 'hecho')`);
    rejects(() => run(db, `UPDATE owner_task_log SET note = 'x'`), /no se modifica/);
    rejects(() => run(db, `DELETE FROM owner_task_log`), /no se borra/);
  });
});

// ── Flujo de evaluación (migración 0022) — datos FICTICIOS ──
describe('Flujo de evaluación', () => {
  let db;
  beforeEach(() => {
    db = freshDb(); seedUsers(db);
    newCommitment(db, 'c1');
    run(db, `INSERT INTO methodologies (id, commitment_id, version, commitment_type, description_plain, created_by)
             VALUES ('m1', 'c1', 1, 'cuantitativo', 'Explicación en lenguaje claro', 'u-revisor')`);
    run(db, `INSERT INTO methodology_approvals (methodology_id, approved_by) VALUES ('m1', 'u-editor')`);
  });
  const ev = (id, status) => run(db, `INSERT INTO evaluations (id, commitment_id, methodology_id, status, justification, evaluated_by) VALUES (?, 'c1', 'm1', ?, 'Justificación ficticia', 'asistente')`, id, status);
  const evidence = (id, approved) => run(db, `INSERT INTO evidences (id, kind, original_url, accessed_at, created_by, approved_by, approved_at)
    VALUES (?, 'norma_juridica', 'https://example.invalid/boe', '2030-01-01', 'asistente', ?, ?)`, id, approved ? 'u-editor' : null, approved ? '2030-01-01' : null);
  test('antes de la toma de posesión solo cabe «no evaluable»', () => {
    rejects(() => ev('e1', 'en_ejecucion'), /toma de posesión/);
    ev('e0', 'no_evaluable');
    inauguration(db, '2099-01-01'); // toma futura: tampoco
    rejects(() => ev('e2', 'en_ejecucion'), /toma de posesión/);
  });
  test('un estado que afirma algo necesita una prueba aprobada; «sin avances» no', () => {
    inauguration(db);
    ev('e1', 'cumplido');
    rejects(() => run(db, `INSERT INTO evaluation_approvals (evaluation_id, approved_by) VALUES ('e1', 'u-editor')`), /prueba oficial/);
    evidence('p1', false);
    run(db, `INSERT INTO evaluation_evidences (evaluation_id, evidence_id) VALUES ('e1', 'p1')`);
    rejects(() => run(db, `INSERT INTO evaluation_approvals (evaluation_id, approved_by) VALUES ('e1', 'u-editor')`), /sin aprobar|prueba oficial/);
    run(db, `UPDATE evidences SET approved_by = 'u-editor', approved_at = '2030-01-02' WHERE id = 'p1'`);
    run(db, `INSERT INTO evaluation_approvals (evaluation_id, approved_by) VALUES ('e1', 'u-editor')`);
    assert.equal(get(db, `SELECT evaluation_status FROM commitments WHERE id = 'c1'`).evaluation_status, 'cumplido');
    evidence('p2', true);
    rejects(() => run(db, `INSERT INTO evaluation_evidences (evaluation_id, evidence_id) VALUES ('e1', 'p2')`), /ya está decidida/);
    ev('e2', 'sin_avances_acreditados');
    run(db, `INSERT INTO evaluation_approvals (evaluation_id, approved_by) VALUES ('e2', 'u-editor')`);
  });
  test('rechazos: solo editores, con motivo; no se aprueba lo rechazado ni se rechaza lo aprobado; pendientes', () => {
    inauguration(db);
    ev('e1', 'sin_avances_acreditados'); ev('e2', 'sin_avances_acreditados');
    assert.equal(all(db, `SELECT id FROM v_pending_evaluations`).length, 2);
    rejects(() => run(db, `INSERT INTO evaluation_rejections (evaluation_id, rejected_by, reason) VALUES ('e1', 'u-revisor', 'motivo largo')`), /editor o administrador/);
    rejects(() => run(db, `INSERT INTO evaluation_rejections (evaluation_id, rejected_by, reason) VALUES ('e1', 'u-editor', 'no')`), /CHECK/);
    run(db, `INSERT INTO evaluation_rejections (evaluation_id, rejected_by, reason) VALUES ('e1', 'u-editor', 'Falta la fuente oficial')`);
    rejects(() => run(db, `INSERT INTO evaluation_approvals (evaluation_id, approved_by) VALUES ('e1', 'u-editor')`), /rechazada/);
    run(db, `INSERT INTO evaluation_approvals (evaluation_id, approved_by) VALUES ('e2', 'u-editor')`);
    rejects(() => run(db, `INSERT INTO evaluation_rejections (evaluation_id, rejected_by, reason) VALUES ('e2', 'u-editor', 'Motivo cualquiera')`), /ya está aprobada/);
    assert.equal(all(db, `SELECT id FROM v_pending_evaluations`).length, 0);
    rejects(() => run(db, `DELETE FROM evaluation_rejections`), /no se borran/);
  });
});

// ── Alertas del Consejo de Ministros (migración 0023) — datos FICTICIOS ──
describe('Alertas del Consejo de Ministros', () => {
  test('una alerta se revisa una vez y no se borra; dirección de La Moncloa obligatoria', () => {
    const db = freshDb(); seedUsers(db);
    const ins = (id, url) => run(db, `INSERT INTO cm_alerts (id, rule, cm_date, ministry, item_type, title, url) VALUES (?, 'iniciativa_legislativa', '2031-01-14', 'Vivienda', 'anteproyecto_ley', 'Anteproyecto ficticio', ?)`, id, url);
    rejects(() => ins('a0', 'https://example.invalid/x'), /CHECK/);
    ins('a1', 'https://www.lamoncloa.gob.es/x');
    run(db, `UPDATE cm_alerts SET status = 'revisada', reviewed_by = 'u-editor', reviewed_at = '2031-01-15' WHERE id = 'a1'`);
    rejects(() => run(db, `UPDATE cm_alerts SET status = 'descartada' WHERE id = 'a1'`), /no se modifica/);
    rejects(() => run(db, `DELETE FROM cm_alerts`), /no se borran/);
  });
});
