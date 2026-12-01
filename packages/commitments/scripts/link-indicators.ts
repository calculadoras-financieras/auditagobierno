// Enlaza indicadores con compromisos YA PUBLICADOS, según el apartado "indicadores" de cada ficha en data/compromisos.
// La sincronización normal no toca compromisos publicados; este script solo AÑADE enlaces que falten (nunca cambia el
// texto, las citas ni el estado del compromiso) y deja constancia en el historial con la persona que lo autoriza.
// Solo enlaza indicadores con ficha aprobada y publicada.
// Uso: npm run link-indicators -w @ag/commitments -- --target local|staging --user <id> --codes PP-VIV-0001 --note "…"
import { insertSql, sqlValue } from '@ag/indicators';
import { commitmentId } from '../src/ids.ts';
import { loadData } from '../src/load.ts';
import { dbFrom, parseArgs, ROOT } from './common.ts';

const args = parseArgs(process.argv.slice(2));
const db = dbFrom(args);
const user = args.get('user');
const note = args.get('note');
const codes = args.get('codes')?.split(',').map((s) => s.trim()).filter(Boolean);
if (!user || !note || !codes?.length) throw new Error('Faltan --user, --codes o --note');
const [u] = await db.query<{ role: string; active: number }>(`SELECT role, active FROM users WHERE id = ${sqlValue(user)}`);
if (!u || !['editor', 'admin'].includes(u.role) || u.active !== 1) throw new Error(`El usuario ${user} no existe o no puede aprobar`);

const d = loadData(ROOT);
for (const code of codes) {
  const c = d.commitments.find((x) => x.data.codigo === code)?.data;
  if (!c) throw new Error(`No existe la ficha ${code} en data/compromisos`);
  const id = commitmentId(code);
  const existing = new Set((await db.query<{ indicator_id: string }>(`SELECT indicator_id FROM commitment_indicators WHERE commitment_id = ${sqlValue(id)}`)).map((r) => r.indicator_id));
  const stmts: string[] = [];
  for (const i of c.indicadores) {
    if (existing.has(i.id)) continue;
    const [ind] = await db.query<{ ok: number }>(`SELECT 1 AS ok FROM indicators WHERE id = ${sqlValue(i.id)} AND approved_at IS NOT NULL AND published_at IS NOT NULL`);
    if (!ind) throw new Error(`${code}: el indicador ${i.id} no tiene la ficha aprobada y publicada`);
    stmts.push(
      insertSql('commitment_indicators', { commitment_id: id, indicator_id: i.id, relation: i.relacion, note: i.nota }),
      insertSql('audit_log', { actor: user, action: 'enlazar_indicador', entity: 'commitments', entity_id: id, note: `${i.id} (${i.relacion}). ${note}`.slice(0, 1000) }),
    );
  }
  if (stmts.length) await db.exec(stmts);
  console.log(`${code}: ${stmts.length / 2} indicador(es) enlazado(s)${stmts.length ? '' : ' (ya estaban)'}.`);
}
