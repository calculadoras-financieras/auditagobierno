// Registra la aprobación humana (y opcionalmente la publicación) de compromisos.
// SOLO se ejecuta cuando el propietario ha aprobado expresamente esos compromisos.
// Uso: npm run approve -w @ag/commitments -- --target staging --user u-propietario --codes PP-VIV-0001,VOX-FIS-0002 [--publish] --note "…"
import { sqlValue } from '@ag/indicators';
import { approveCommitmentSql } from '../src/sync.ts';
import { dbFrom, parseArgs } from './common.ts';

const args = parseArgs(process.argv.slice(2));
const db = dbFrom(args);
const user = args.get('user');
const note = args.get('note');
const codes = args.get('codes')?.split(',').map((s) => s.trim()).filter(Boolean);
if (!user || !note || !codes?.length) throw new Error('Faltan --user, --codes o --note');
const [u] = await db.query<{ role: string; active: number }>(`SELECT role, active FROM users WHERE id = ${sqlValue(user)}`);
if (!u || !['editor', 'admin'].includes(u.role) || u.active !== 1) throw new Error(`El usuario ${user} no existe o no puede aprobar`);
for (const code of codes) {
  await db.exec(approveCommitmentSql(code, user, args.get('publish') === 'true', note));
  const [c] = await db.query<{ workflow_status: string }>(`SELECT workflow_status FROM commitments WHERE public_code = ${sqlValue(code)}`);
  console.log(`${code}: ${c?.workflow_status ?? 'no existe'}`);
}
