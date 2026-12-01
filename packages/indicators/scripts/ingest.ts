// Sincroniza las fichas y captura observaciones de los indicadores APROBADOS.
// Uso (desde la raíz):
//   npm run ingest -w @ag/indicators -- --target local
//   npm run ingest -w @ag/indicators -- --target staging [--only id1,id2] [--sync-only]
//   npm run ingest -w @ag/indicators -- --target production --confirm-production
import { WranglerDb } from '../src/db.ts';
import { ingestApproved, syncFichas } from '../src/ingest.ts';
import { CATALOG } from '@ag/connectors';
import { markSourceSql, syncSources } from '../src/sources.ts';
import { parseArgs, targetFrom } from './args.ts';

const args = parseArgs(process.argv.slice(2));
const db = new WranglerDb(targetFrom(args));
console.log(`Base de datos: ${db.label}`);

await syncSources(db);
const sync = await syncFichas(db);
console.log(`Fichas → nuevas: ${sync.created.length}, actualizadas: ${sync.updated.length}, sin cambios: ${sync.unchanged.length}`);
if (sync.approvalRevoked.length) {
  console.log(`⚠ Fichas aprobadas que han cambiado y vuelven a necesitar aprobación: ${sync.approvalRevoked.join(', ')}`);
}

if (args.get('sync-only') !== 'true') {
  const only = args.get('only')?.split(',').map((s) => s.trim()).filter(Boolean);
  const results = await ingestApproved(db, { ...(only ? { only } : {}), pauseMs: 1500, respectFrequency: args.get('scheduled') === 'true' });
  for (const r of results) {
    const icon = r.status === 'ok' ? '✔' : r.status === 'omitido' ? '·' : '✘';
    const detail = r.status === 'ok' ? `nuevos: ${r.newPeriods}, revisiones: ${r.revisions}, sin cambios: ${r.unchanged}` : r.message;
    console.log(`${icon} ${r.indicatorId}: ${detail}`);
  }
  // Anotar la comprobación en el catálogo de fuentes (solo si se consultó algo de ese organismo).
  const marks: string[] = [];
  for (const [connector, sourceId] of [['ine', 'src-ine-api'], ['eurostat', 'src-eurostat-api']] as const) {
    const rs = results.filter((r) => r.status !== 'omitido' && CATALOG.find((c) => c.id === r.indicatorId)?.connector === connector);
    if (rs.length === 0) continue;
    const errs = rs.filter((r) => r.status === 'error');
    marks.push(markSourceSql(sourceId, errs.length ? 'error' : 'ok', errs.length ? errs.map((e) => `${e.indicatorId}: ${e.message}`).join(' | ') : null));
  }
  await db.exec(marks);
  if (results.some((r) => r.status === 'error')) process.exitCode = 1;
}
