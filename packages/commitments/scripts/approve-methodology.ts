// Registra la aprobación humana de metodologías de evaluación.
// SOLO se ejecuta cuando el propietario las ha aprobado expresamente.
// Uso: npm run approve-methodology -w @ag/commitments -- --target staging --user u-propietario --codes A,B|all --note "…"
import { sqlValue } from '@ag/indicators';
import { loadData } from '../src/load.ts';
import { approveMethodologySql, methodologyId } from '../src/methodology.ts';
import { dbFrom, parseArgs, ROOT } from './common.ts';

const args = parseArgs(process.argv.slice(2));
const db = dbFrom(args);
const user = args.get('user');
const note = args.get('note');
const codesArg = args.get('codes');
if (!user || !note || !codesArg) throw new Error('Faltan --user, --codes o --note');
const d = loadData(ROOT);
const latest = new Map<string, number>();
for (const m of d.methodologies) latest.set(m.data.codigo, Math.max(latest.get(m.data.codigo) ?? 0, m.data.version));
const codes = codesArg === 'all' ? [...latest.keys()] : codesArg.split(',').map((s) => s.trim());
const [u] = await db.query<{ role: string; active: number }>(`SELECT role, active FROM users WHERE id = ${sqlValue(user)}`);
if (!u || !['editor', 'admin'].includes(u.role) || u.active !== 1) throw new Error(`El usuario ${user} no existe o no puede aprobar`);
const approved = new Set((await db.query<{ methodology_id: string }>('SELECT methodology_id FROM methodology_approvals')).map((r) => r.methodology_id));
const statements: string[] = [];
for (const code of codes) {
  const v = latest.get(code);
  if (!v) throw new Error(`No hay metodología para ${code}`);
  if (approved.has(methodologyId(code, v))) { console.log(`${code} v${v}: ya estaba aprobada`); continue; }
  statements.push(...approveMethodologySql(code, v, user, note));
  console.log(`${code} v${v}: aprobada`);
}
await db.exec(statements);
