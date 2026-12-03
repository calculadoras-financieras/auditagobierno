// La comprobación de las copias de seguridad (verify-backup.mjs) debe aceptar una exportación con las filas en un orden
// que rompe las claves fila a fila (así exporta D1) y rechazar una con referencias realmente rotas.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

const SCRIPT = fileURLToPath(new URL('../scripts/verify-backup.mjs', import.meta.url));
const SCHEMA = `PRAGMA defer_foreign_keys=TRUE;
CREATE TABLE d1_migrations(id INTEGER PRIMARY KEY, name TEXT);
INSERT INTO d1_migrations VALUES(1,'0001');
CREATE TABLE statements(id TEXT PRIMARY KEY, commitment_id TEXT REFERENCES commitments(id));
CREATE TABLE commitments(id TEXT PRIMARY KEY);
CREATE TABLE observations(id INTEGER);
CREATE TABLE candidates(id INTEGER);
CREATE TABLE audit_log(id INTEGER);
CREATE TRIGGER t BEFORE DELETE ON commitments BEGIN SELECT RAISE(ABORT, 'no'); END;
`;
const run = (sql: string) => {
  const f = join(mkdtempSync(join(tmpdir(), 'ag-copia-')), 'copia.sql');
  writeFileSync(f, sql);
  return spawnSync(process.execPath, [SCRIPT, f], { encoding: 'utf8' });
};

describe('comprobación de las copias de seguridad', () => {
  test('acepta filas que aparecen antes que aquella a la que hacen referencia', () => {
    const r = run(SCHEMA + "INSERT INTO statements VALUES('s1','c1');\nINSERT INTO commitments VALUES('c1');\n");
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain('Copia restaurable');
  });
  test('rechaza una copia con referencias rotas', () => {
    const r = run(SCHEMA + "INSERT INTO statements VALUES('s1','no-existe');\n");
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('referencias rotas');
  });
});
