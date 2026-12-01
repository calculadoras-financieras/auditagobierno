// Comprueba que una copia de seguridad de D1 (fichero .sql exportado con `wrangler d1 export`) se puede restaurar:
// la carga en una base de datos SQLite vacía, en memoria, y cuenta los registros principales.
// Uso: node packages/db/scripts/verify-backup.mjs copia.sql
// No escribe nada en ningún sitio. Si la copia está incompleta o dañada, termina con error.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) throw new Error('Falta el fichero .sql');
const db = new DatabaseSync(':memory:');
db.exec(readFileSync(file, 'utf8'));
const n = (sql) => db.prepare(sql).get().n;
const counts = {
  migraciones: n('SELECT COUNT(*) AS n FROM d1_migrations'),
  compromisos: n('SELECT COUNT(*) AS n FROM commitments'),
  declaraciones: n('SELECT COUNT(*) AS n FROM statements'),
  observaciones: n('SELECT COUNT(*) AS n FROM observations'),
  candidatos: n('SELECT COUNT(*) AS n FROM candidates'),
  historial: n('SELECT COUNT(*) AS n FROM audit_log'),
  reglas: n("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'trigger'"),
};
console.log(`Copia restaurable: ${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
if (counts.migraciones === 0 || counts.reglas === 0) {
  console.error('La copia no contiene el esquema completo');
  process.exitCode = 1;
}
