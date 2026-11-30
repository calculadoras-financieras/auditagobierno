// Registra la aprobación (y opcionalmente la publicación) de fichas de indicador por un editor.
// SOLO se ejecuta cuando el propietario ha aprobado expresamente esas fichas.
// Uso: npm run approve -w @ag/indicators -- --target staging --user <id> --ids all|id1,id2 [--publish] --note "texto"
import { CATALOG } from '@ag/connectors';
import { WranglerDb } from '../src/db.ts';
import { sqlValue } from '../src/sql.ts';
import { approveIndicatorSql } from '../src/statements.ts';
import { parseArgs, targetFrom } from './args.ts';

const args = parseArgs(process.argv.slice(2));
const db = new WranglerDb(targetFrom(args));
const user = args.get('user');
const note = args.get('note');
const idsArg = args.get('ids');
if (!user || !idsArg || !note) throw new Error('Faltan --user, --ids o --note');
const ids = idsArg === 'all' ? CATALOG.map((c) => c.id) : idsArg.split(',').map((s) => s.trim());
const unknown = ids.filter((id) => !CATALOG.some((c) => c.id === id));
if (unknown.length) throw new Error(`Fichas desconocidas: ${unknown.join(', ')}`);

const [u] = await db.query<{ role: string; active: number }>(`SELECT role, active FROM users WHERE id = ${sqlValue(user)}`);
if (!u || !['editor', 'admin'].includes(u.role) || u.active !== 1) throw new Error(`El usuario ${user} no existe o no puede aprobar`);

const pending = (await db.query<{ id: string }>(
  `SELECT id FROM indicators WHERE approved_at IS NULL AND id IN (${ids.map(sqlValue).join(', ')})`,
)).map((r) => r.id);
await db.exec(pending.flatMap((id) => approveIndicatorSql(id, user, args.get('publish') === 'true', note)));
console.log(`${db.label}: ${pending.length} ficha(s) aprobada(s)${args.get('publish') === 'true' ? ' y publicada(s)' : ''}: ${pending.join(', ') || '—'}`);
