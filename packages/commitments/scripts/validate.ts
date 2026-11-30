// Valida todas las fichas de data/ sin tocar ninguna base de datos.
// Uso: npm run validate -w @ag/commitments
import { loadData } from '../src/load.ts';
import { ROOT } from './common.ts';

const d = loadData(ROOT);
console.log(`Evidencias: ${d.evidences.length} · Compromisos: ${d.commitments.length} · Declaraciones: ${d.commitments.reduce((n, c) => n + c.data.declaraciones.length, 0)} · Metodologías: ${d.methodologies.length}`);
if (d.errors.length) {
  for (const e of d.errors) console.log(`✘ ${e}`);
  process.exitCode = 1;
} else console.log('✔ Todas las fichas son válidas');
