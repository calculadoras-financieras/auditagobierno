// Comprobación mensual de derogaciones en la API de legislación consolidada del BOE.
// Uso: npm run boe-derogations -w @ag/commitments -- --target staging
import { finishFetchRunSql, markSourceSql, startFetchRunSql, syncSources } from '@ag/indicators';
import { checkDerogations } from '../src/boe-watch.ts';
import { dbFrom, parseArgs } from './common.ts';

const db = dbFrom(parseArgs(process.argv.slice(2)));
await syncSources(db);
const runId = crypto.randomUUID();
await db.exec([startFetchRunSql(runId, 'boe:derogaciones')]);
try {
  const r = await checkDerogations(db, { runId });
  await db.exec([finishFetchRunSql(runId, 'ok', r.length, r.filter((x) => x.derogated).length, null), markSourceSql('src-boe-legislacion', 'ok')]);
  for (const x of r) console.log(`${x.derogated ? '⚠ DEROGADA (alerta creada)' : '✔ vigente'} · ${x.boeId}`);
} catch (e) {
  await db.exec([finishFetchRunSql(runId, 'error', 0, 0, (e as Error).message.slice(0, 1000)), markSourceSql('src-boe-legislacion', 'error', (e as Error).message)]);
  throw e;
}
