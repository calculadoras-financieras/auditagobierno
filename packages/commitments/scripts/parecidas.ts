// Promesas publicadas parecidas a un texto o a las alertas del último parte. Solo lee.
// Uso: npm run parecidas -w @ag/commitments -- --target staging --parte
//      npm run parecidas -w @ag/commitments -- --target staging --texto "Real decreto-ley de pensiones" [--max 10]
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ParteMemory } from '../src/parte.ts';
import { PROMISES_SQL, renderSimilar, similarPromises, type PromiseRow } from '../src/similar.ts';
import { dbFrom, parseArgs, ROOT } from './common.ts';

const args = parseArgs(process.argv.slice(2));
const target = args.get('target') ?? 'local';
if (target !== 'local' && target !== 'staging') throw new Error('--target debe ser local o staging');
const max = Math.min(Math.max(Math.trunc(Number(args.get('max') ?? 10)) || 10, 1), 10);
const text = args.get('texto');
let searches: { title: string; text: string; code: string | null }[];
if (text && text !== 'true') searches = [{ title: text, text, code: null }];
else if (args.has('parte')) {
  let mem: ParteMemory | null = null;
  try { mem = JSON.parse(readFileSync(join(ROOT, '.agentes', `parte-${target}.json`), 'utf8')) as ParteMemory; } catch { /* sin parte */ }
  if (!mem?.last) throw new Error('No hay un parte reciente sin contar: ejecute antes «parte».');
  searches = mem.last.items.flatMap((i) => (i.search ? [{ title: `[${i.key}] ${i.search.text}`, ...i.search }] : []));
  if (!searches.length) console.log('El último parte no tiene alertas del BOE ni del Consejo de Ministros.');
} else throw new Error('Falta --texto "…" o --parte');
if (searches.length) {
  const rows = await dbFrom(new Map([['target', target]])).query<PromiseRow>(PROMISES_SQL);
  if (!rows.length) throw new Error('La base de datos no ha devuelto ninguna promesa publicada.');
  console.log(`Buscado entre ${rows.length} promesas publicadas, por palabras y normas citadas. Parecerse no significa que esté afectada.`);
  for (const s of searches) console.log(`\n== ${s.title}\n${renderSimilar(similarPromises(s.text, rows, { code: s.code, max }))}`);
}
