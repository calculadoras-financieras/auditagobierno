// Pruebas del sistema de compromisos con una base SQLite real (mismas migraciones que D1).
// Los compromisos de estas pruebas son FICTICIOS y solo existen aquí.
import { beforeEach, describe, expect, test } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { insertSql, type Db } from '@ag/indicators';
import {
  approveCommitmentSql, CommitmentFileSchema, loadData, syncCommitments, type CommitmentFile, type EvidenceFile,
} from '../src/index.ts';

const MIGRATIONS = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'db', 'migrations');

class SqliteDb implements Db {
  readonly label = 'sqlite de prueba';
  readonly raw = new DatabaseSync(':memory:');
  constructor() {
    this.raw.exec('PRAGMA foreign_keys = ON;');
    for (const f of readdirSync(MIGRATIONS).filter((x) => x.endsWith('.sql')).sort()) this.raw.exec(readFileSync(join(MIGRATIONS, f), 'utf8'));
  }
  async query<T>(sql: string) { return this.raw.prepare(sql).all() as T[]; }
  async exec(statements: string[]) {
    this.raw.exec('BEGIN');
    try { for (const s of statements) this.raw.exec(s); this.raw.exec('COMMIT'); } catch (e) { this.raw.exec('ROLLBACK'); throw e; }
  }
}

const EV: EvidenceFile = {
  id: 'ev-prueba-programa', tipo: 'programa_electoral', url: 'https://example.invalid/programa.pdf', titulo: 'Programa de prueba',
  autor: 'Partido de prueba', organismo_o_medio: 'Web de prueba', fecha_publicacion: '2026-11-10', fecha_consulta: '2026-11-30',
  sha256: 'a'.repeat(64), copia_archivada: null, licencia: 'Cita breve con fines de análisis (art. 32 LPI)', es_fuente_primaria: true,
};

const commitment = (over: Partial<CommitmentFile> = {}): CommitmentFile => ({
  codigo: 'PP-VIV-0001', origen: 'individual', partidos: ['pp'], texto_normalizado: 'Compromiso ficticio de prueba sobre vivienda',
  categoria: 'vivienda', tipo: 'cuantitativo', objetivo: '100 unidades', plazo_fecha: null, plazo_texto: 'en la legislatura',
  ambito_territorial: 'España', administracion_competente: 'compartida', responsabilidad: 'electoral', condicion: null, legislatura: null,
  declaraciones: [{
    id: 'd1', partido: 'pp', persona: null, cita: 'Texto literal ficticio de prueba', tipo: 'promesa_explicita', condicion: null,
    fecha: '2026-11-10', lugar: null, contexto: 'Programa electoral', evidencia: EV.id, pagina: 12, segundo_inicio: null,
    verificacion: 'verificado', extraido_por: 'ia', confianza: 0.9,
  }],
  indicadores: [], notas_revision: null, ...over,
});

describe('Formato de las fichas', () => {
  test('una ficha correcta es válida', () => {
    expect(CommitmentFileSchema.safeParse(commitment()).success).toBe(true);
  });
  test('no se puede atribuir a un partido la declaración de otro', () => {
    const c = commitment({ declaraciones: [{ ...commitment().declaraciones[0]!, partido: 'vox' }] });
    const r = CommitmentFileSchema.safeParse(c);
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain('nunca se atribuye');
  });
  test('una opinión o intención sola no basta para crear un compromiso', () => {
    const c = commitment({ declaraciones: [{ ...commitment().declaraciones[0]!, tipo: 'intencion_politica' }] });
    expect(CommitmentFileSchema.safeParse(c).success).toBe(false);
  });
  test('un compromiso compartido necesita declaración de cada partido y código PPVOX', () => {
    const d = commitment().declaraciones[0]!;
    const ok = commitment({ codigo: 'PPVOX-VIV-0001', origen: 'compartido', partidos: ['pp', 'vox'], declaraciones: [d, { ...d, id: 'd2', partido: 'vox' }] });
    expect(CommitmentFileSchema.safeParse(ok).success).toBe(true);
    expect(CommitmentFileSchema.safeParse({ ...ok, declaraciones: [d] }).success).toBe(false);
    expect(CommitmentFileSchema.safeParse({ ...ok, codigo: 'PP-VIV-0002' }).success).toBe(false);
  });
  test('un compromiso condicionado debe registrar la condición', () => {
    const c = commitment({ declaraciones: [{ ...commitment().declaraciones[0]!, tipo: 'compromiso_condicionado' }] });
    expect(CommitmentFileSchema.safeParse(c).success).toBe(false);
  });
  test('la carga desde carpetas detecta evidencias inexistentes y páginas que faltan', () => {
    const root = mkdtempSync(join(tmpdir(), 'ag-data-'));
    mkdirSync(join(root, 'data', 'evidencias'), { recursive: true });
    mkdirSync(join(root, 'data', 'compromisos', 'pp'), { recursive: true });
    writeFileSync(join(root, 'data', 'evidencias', `${EV.id}.json`), JSON.stringify(EV));
    const bad = commitment({ declaraciones: [{ ...commitment().declaraciones[0]!, pagina: null }] });
    writeFileSync(join(root, 'data', 'compromisos', 'pp', 'PP-VIV-0001.json'), JSON.stringify(bad));
    const r = loadData(root);
    expect(r.errors.join(' ')).toContain('debe indicar la página');
  });
});

describe('Importación y aprobación', () => {
  let db: SqliteDb;
  beforeEach(async () => {
    db = new SqliteDb();
    await db.exec([insertSql('users', { id: 'u-ed', name: 'Editora de prueba', email: 'ed@test.invalid', role: 'editor' })]);
  });

  test('importar crea el compromiso EN REVISIÓN y no aparece en la web pública', async () => {
    const r = await syncCommitments(db, [commitment()], [EV]);
    expect(r.created).toEqual(['PP-VIV-0001']);
    const [c] = await db.query<{ workflow_status: string }>(`SELECT workflow_status FROM commitments`);
    expect(c!.workflow_status).toBe('en_revision');
    expect(await db.query('SELECT * FROM v_public_commitments')).toHaveLength(0);
    expect((await syncCommitments(db, [commitment()], [EV])).unchanged).toEqual(['PP-VIV-0001']);
  });

  test('aprobar y publicar: aparece en la web con su declaración y su evidencia', async () => {
    await syncCommitments(db, [commitment()], [EV]);
    await db.exec(approveCommitmentSql('PP-VIV-0001', 'u-ed', true, 'prueba'));
    expect(await db.query('SELECT * FROM v_public_commitments')).toHaveLength(1);
    expect(await db.query('SELECT * FROM v_public_statements')).toHaveLength(1);
    expect(await db.query('SELECT * FROM v_public_evidences')).toHaveLength(1);
    const log = await db.query<{ action: string }>(`SELECT action FROM audit_log WHERE entity = 'commitments' ORDER BY id`);
    expect(log.map((l) => l.action)).toEqual(['importar', 'aprobar', 'publicar']);
  });

  test('una ficha en revisión se actualiza; una publicada NO (requiere corrección pública)', async () => {
    await syncCommitments(db, [commitment()], [EV]);
    const changed = commitment({ texto_normalizado: 'Compromiso ficticio de prueba con texto corregido' });
    expect((await syncCommitments(db, [changed], [EV])).updated).toEqual(['PP-VIV-0001']);
    await db.exec(approveCommitmentSql('PP-VIV-0001', 'u-ed', true, 'prueba'));
    const again = commitment({ texto_normalizado: 'Otro texto distinto para el compromiso ficticio' });
    expect((await syncCommitments(db, [again], [EV])).needCorrection).toEqual(['PP-VIV-0001']);
    const [c] = await db.query<{ normalized_text: string }>('SELECT normalized_text FROM commitments');
    expect(c!.normalized_text).toBe('Compromiso ficticio de prueba con texto corregido');
  });

  test('una cita pendiente de fuente primaria impide publicar', async () => {
    const c = commitment({ declaraciones: [{ ...commitment().declaraciones[0]!, verificacion: 'pendiente_fuente_primaria' }] });
    await syncCommitments(db, [c], [EV]);
    await expect(db.exec(approveCommitmentSql('PP-VIV-0001', 'u-ed', true, 'prueba'))).rejects.toThrow(/declaración propia/);
  });

  test('categorías, partidos o indicadores inexistentes se rechazan antes de escribir', async () => {
    const r = await syncCommitments(db, [commitment({ categoria: 'no-existe' })], [EV]);
    expect(r.errors[0]).toContain('categoría desconocida');
    expect(await db.query('SELECT * FROM commitments')).toHaveLength(0);
  });

  test('la URL de una evidencia no puede cambiar', async () => {
    await syncCommitments(db, [commitment()], [EV]);
    const r = await syncCommitments(db, [commitment()], [{ ...EV, url: 'https://example.invalid/otro.pdf' }]);
    expect(r.errors[0]).toContain('no pueden cambiar');
  });
});

// ───────────── Metodologías ─────────────
import { approveMethodologySql, MethodologyFileSchema, methodologyId, syncMethodologies, type MethodologyFile } from '../src/index.ts';

const crit = Object.fromEntries(['cumplido', 'parcialmente_cumplido', 'en_ejecucion', 'incumplido', 'sin_avances_acreditados', 'no_evaluable', 'suspendido_retirado', 'modificado']
  .map((k) => [k, `Criterio de prueba para ${k}`])) as MethodologyFile['criterios'];
const METHOD: MethodologyFile = {
  codigo: 'PP-VIV-0001', version: 1, tipo: 'cuantitativo',
  descripcion: 'Metodología ficticia de prueba con una descripción suficientemente larga para superar el mínimo exigido por el esquema.',
  periodo: { inicio: 'toma_de_posesion', fin: 'fin_legislatura', plazo_propio_texto: null },
  fuentes: [{ nombre: 'Fuente de prueba', url: null }], normas_afectadas: [], indicadores: [], hitos: [],
  formula: { tipo: 'progreso_hacia_objetivo', descripcion: 'Fórmula ficticia de prueba' }, criterios: crit,
  comprobacion_automatica: null, notas_revision: null,
};

describe('Metodologías', () => {
  let db: SqliteDb;
  beforeEach(async () => {
    db = new SqliteDb();
    await db.exec([insertSql('users', { id: 'u-ed', name: 'Editora de prueba', email: 'ed@test.invalid', role: 'editor' })]);
    await syncCommitments(db, [commitment()], [EV]);
  });

  test('deben definir los 8 estados', () => {
    const { modificado: _omit, ...sinUno } = crit;
    expect(MethodologyFileSchema.safeParse({ ...METHOD, criterios: sinUno }).success).toBe(false);
  });

  test('no se acepta una metodología de otro tipo que el compromiso', async () => {
    const r = await syncMethodologies(db, [{ ...METHOD, tipo: 'legislativo' }]);
    expect(r.errors[0]).toContain('distinto del compromiso');
  });

  test('importar no aprueba; sin aprobación no se puede evaluar; aprobada se ve en la web', async () => {
    expect((await syncMethodologies(db, [METHOD])).created).toEqual(['PP-VIV-0001']);
    // Toma de posesión FICTICIA: desde la migración 0022 no se evalúa sin ella.
    await db.exec([
      `INSERT INTO legislatures (id, number) VALUES ('L-PRUEBA', 99)`,
      `UPDATE settings SET value = 'L-PRUEBA' WHERE key = 'legislatura_referencia'`,
      `INSERT INTO legislature_events (id, legislature_id, kind, event_date, status, description, source_title, source_url, approved_by, approved_at) VALUES ('t', 'L-PRUEBA', 'toma_posesion', '2020-01-01', 'ocurrido', 'Toma ficticia de prueba', 'Fuente ficticia de prueba', 'https://example.invalid/boe', 'u-ed', '2020-01-01')`,
    ]);
    const evalSql =`INSERT INTO evaluations (id, commitment_id, methodology_id, status, justification, evaluated_by) VALUES ('e1', 'pp-viv-0001', '${methodologyId('PP-VIV-0001', 1)}', 'en_ejecucion', 'prueba', 'system:motor')`;
    await expect(db.exec([evalSql])).rejects.toThrow(/metodología aprobada/);
    await db.exec(approveCommitmentSql('PP-VIV-0001', 'u-ed', true, 'prueba'));
    expect(await db.query('SELECT * FROM v_public_methodologies')).toHaveLength(0);
    await db.exec(approveMethodologySql('PP-VIV-0001', 1, 'u-ed', 'prueba'));
    expect(await db.query('SELECT * FROM v_public_methodologies')).toHaveLength(1);
    await db.exec([evalSql]);
  });

  test('una metodología aprobada no se modifica: hay que crear la versión 2, que sustituye a la 1', async () => {
    await syncMethodologies(db, [METHOD]);
    await db.exec(approveMethodologySql('PP-VIV-0001', 1, 'u-ed', 'prueba'));
    const changed = { ...METHOD, descripcion: METHOD.descripcion + ' Texto cambiado.' };
    expect((await syncMethodologies(db, [changed])).errors[0]).toContain('cree la versión 2');
    expect((await syncMethodologies(db, [METHOD, { ...changed, version: 2 }])).created).toEqual(['PP-VIV-0001']);
    await db.exec(approveMethodologySql('PP-VIV-0001', 2, 'u-ed', 'prueba'));
    const rows = await db.query<{ id: string; superseded_by: string | null }>('SELECT id, superseded_by FROM methodologies ORDER BY version');
    expect(rows).toEqual([{ id: 'pp-viv-0001--m1', superseded_by: 'pp-viv-0001--m2' }, { id: 'pp-viv-0001--m2', superseded_by: null }]);
  });
});
