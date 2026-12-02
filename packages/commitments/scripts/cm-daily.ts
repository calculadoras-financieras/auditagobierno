// Vigilancia diaria de las referencias del Consejo de Ministros (La Moncloa): lee las más recientes del índice y deja
// alertas para revisión humana. Repetirla no duplica nada. Uso: npm run cm-daily -w @ag/commitments -- --target staging
// [--url <dirección de una referencia concreta de lamoncloa.gob.es>]
import { fetchCmIndex, fetchCmReference, type CmReference } from '@ag/connectors';
import { finishFetchRunSql, markSourceSql, startFetchRunSql, syncSources } from '@ag/indicators';
import { watchCmReferences } from '../src/cm-watch.ts';
import { dbFrom, parseArgs } from './common.ts';

const args = parseArgs(process.argv.slice(2));
const db = dbFrom(args);
const max = Math.min(Number(args.get('max') ?? 2), 10);
await syncSources(db);
const runId = crypto.randomUUID();
await db.exec([startFetchRunSql(runId, 'moncloa:referencias')]);
try {
  const one = args.get('url');
  if (one && !one.startsWith('https://www.lamoncloa.gob.es/consejodeministros/referencias/')) throw new Error('--url debe ser una referencia de www.lamoncloa.gob.es');
  const urls = one ? [one] : (await fetchCmIndex()).slice(0, max);
  const refs: CmReference[] = [];
  for (const u of urls) refs.push(await fetchCmReference(u));
  const r = await watchCmReferences(db, refs, { runId });
  await db.exec([finishFetchRunSql(runId, 'ok', r.items, r.matches, null), markSourceSql('src-moncloa-referencias', 'ok')]);
  console.log(`${db.label} · referencias: ${refs.map((x) => x.date).join(', ') || 'ninguna'} · asuntos: ${r.items} · normas vigiladas: ${r.norms} · coincidencias: ${r.matches} · alertas pendientes: ${r.pending}`);
} catch (e) {
  await db.exec([finishFetchRunSql(runId, 'error', 0, 0, (e as Error).message.slice(0, 1000)), markSourceSql('src-moncloa-referencias', 'error', (e as Error).message)]);
  throw e;
}
