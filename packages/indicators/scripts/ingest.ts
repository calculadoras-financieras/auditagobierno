// Sincroniza las fichas y captura observaciones de los indicadores APROBADOS.
// Uso (desde la raíz):
//   npm run ingest -w @ag/indicators -- --target local
//   npm run ingest -w @ag/indicators -- --target staging [--only id1,id2] [--sync-only]
//   npm run ingest -w @ag/indicators -- --target production --confirm-production
import { WranglerDb } from '../src/db.ts';
import { ingestApproved, syncFichas } from '../src/ingest.ts';
import { parseArgs, targetFrom } from './args.ts';

const args = parseArgs(process.argv.slice(2));
const db = new WranglerDb(targetFrom(args));
console.log(`Base de datos: ${db.label}`);

const sync = await syncFichas(db);
console.log(`Fichas → nuevas: ${sync.created.length}, actualizadas: ${sync.updated.length}, sin cambios: ${sync.unchanged.length}`);
if (sync.approvalRevoked.length) {
  console.log(`⚠ Fichas aprobadas que han cambiado y vuelven a necesitar aprobación: ${sync.approvalRevoked.join(', ')}`);
}

if (args.get('sync-only') !== 'true') {
  const only = args.get('only')?.split(',').map((s) => s.trim()).filter(Boolean);
  const results = await ingestApproved(db, { ...(only ? { only } : {}), pauseMs: 1500 });
  for (const r of results) {
    const icon = r.status === 'ok' ? '✔' : r.status === 'omitido' ? '·' : '✘';
    const detail = r.status === 'ok' ? `nuevos: ${r.newPeriods}, revisiones: ${r.revisions}, sin cambios: ${r.unchanged}` : r.message;
    console.log(`${icon} ${r.indicatorId}: ${detail}`);
  }
  if (results.some((r) => r.status === 'error')) process.exitCode = 1;
}
