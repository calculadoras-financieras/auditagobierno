// Comprueba que una copia de seguridad de D1 (fichero .sql exportado con `wrangler d1 export`) se puede restaurar:
// la carga en una base de datos SQLite vacía, en memoria, y cuenta los registros principales.
// Uso: node packages/db/scripts/verify-backup.mjs copia.sql
// No escribe nada en ningún sitio. Si la copia está incompleta o dañada, termina con error.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) throw new Error('Falta el fichero .sql');
// La exportación de D1 inserta las tablas en un orden en el que una fila puede aparecer antes que aquella a la que hace
// referencia (empieza con «PRAGMA defer_foreign_keys», que solo actúa dentro de una transacción). Por eso se carga sin
// comprobar las claves fila a fila y, al terminar, se comprueban TODAS las referencias de golpe (foreign_key_check).
const db = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });
db.exec(readFileSync(file, 'utf8'));
const broken = db.prepare('PRAGMA foreign_key_check').all();
if (broken.length > 0) {
  console.error(`La copia tiene ${broken.length} referencias rotas entre tablas; primeras:`, broken.slice(0, 5));
  process.exit(1);
}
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
