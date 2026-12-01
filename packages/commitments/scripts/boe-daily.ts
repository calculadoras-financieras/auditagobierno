// Vigilancia diaria del BOE: revisa los sumarios de los últimos días (por defecto 3, idempotente) y deja alertas
// para revisión humana. Uso: npm run boe-daily -w @ag/commitments -- --target staging [--days 3]
import { finishFetchRunSql, markSourceSql, startFetchRunSql, syncSources } from '@ag/indicators';
import { lastDays, watchBoeDays } from '../src/boe-watch.ts';
import { dbFrom, parseArgs } from './common.ts';

const args = parseArgs(process.argv.slice(2));
const db = dbFrom(args);
const days = lastDays(Math.min(Number(args.get('days') ?? 3), 31));
await syncSources(db);
const runId = crypto.randomUUID();
await db.exec([startFetchRunSql(runId, 'boe:sumario-diario')]);
try {
  const r = await watchBoeDays(db, days, { runId });
  await db.exec([finishFetchRunSql(runId, 'ok', r.daysWithBoe, r.matches, null), markSourceSql('src-boe-sumario', 'ok')]);
  console.log(`${db.label} · días revisados: ${days.join(', ')} · con BOE: ${r.daysWithBoe} · normas vigiladas: ${r.norms} · coincidencias: ${r.matches} · alertas pendientes: ${r.pending}`);
} catch (e) {
  await db.exec([finishFetchRunSql(runId, 'error', 0, 0, (e as Error).message.slice(0, 1000)), markSourceSql('src-boe-sumario', 'error', (e as Error).message)]);
  throw e;
}
