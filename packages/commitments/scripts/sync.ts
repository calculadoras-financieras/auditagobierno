// Importa las fichas a la base de datos (en revisión, sin aprobar ni publicar).
// Uso: npm run sync -w @ag/commitments -- --target local|staging
import { loadData } from '../src/load.ts';
import { syncCommitments } from '../src/sync.ts';
import { syncMethodologies } from '../src/methodology.ts';
import { dbFrom, parseArgs, ROOT } from './common.ts';

const args = parseArgs(process.argv.slice(2));
const d = loadData(ROOT);
if (d.errors.length) {
  for (const e of d.errors) console.log(`✘ ${e}`);
  throw new Error('Hay fichas no válidas: no se importa nada');
}
const db = dbFrom(args);
const r = await syncCommitments(db, d.commitments.map((c) => c.data), d.evidences.map((e) => e.data));
console.log(`${db.label}`);
if (r.errors.length) {
  for (const e of r.errors) console.log(`✘ ${e}`);
  process.exitCode = 1;
} else {
  console.log(`Evidencias → nuevas: ${r.evidencesCreated.length}, actualizadas: ${r.evidencesUpdated.length}`);
  console.log(`Compromisos → nuevos (en revisión): ${r.created.length}, actualizados: ${r.updated.length}, sin cambios: ${r.unchanged.length}`);
  if (r.needCorrection.length || r.evidencesNeedCorrection.length) {
    console.log(`⚠ Cambios en elementos ya aprobados (requieren corrección pública, no se han aplicado): ${[...r.needCorrection, ...r.evidencesNeedCorrection].join(', ')}`);
  }
  const m = await syncMethodologies(db, d.methodologies.map((x) => x.data));
  if (m.errors.length) {
    for (const e of m.errors) console.log(`✘ ${e}`);
    process.exitCode = 1;
  } else {
    console.log(`Metodologías → nuevas (en revisión): ${m.created.length}, actualizadas: ${m.updated.length}, sin cambios: ${m.unchanged.length}`);
  }
}
