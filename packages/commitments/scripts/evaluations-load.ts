// Carga las propuestas de evaluación de data/evaluaciones/ SIN aprobar (se aprueban o rechazan en el panel › Evaluaciones).
// Uso: npm run evaluations-load -w @ag/commitments -- --target local|staging [--id <id de la propuesta>] [--write]
// --id: solo esa propuesta (la revisión diaria carga una a una las que el verificador da por correctas).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { EvaluationFileSchema, planEvaluations, type EvaluationFile } from '../src/evaluation.ts';
import { dbFrom, parseArgs, ROOT } from './common.ts';

const args = parseArgs(process.argv.slice(2));
const dir = join(ROOT, 'data', 'evaluaciones');
const files: EvaluationFile[] = [];
const walk = (d: string) => {
  let names: string[] = [];
  try { names = readdirSync(d); } catch { return; }
  for (const n of names) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (n.endsWith('.json')) {
      const r = EvaluationFileSchema.safeParse(JSON.parse(readFileSync(p, 'utf8')));
      if (!r.success) throw new Error(`${p}: ${r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
      files.push(r.data);
    }
  }
};
walk(dir);
const only = args.get('id');
if (only) {
  files.splice(0, files.length, ...files.filter((x) => x.id === only));
  if (!files.length) throw new Error(`No hay ninguna propuesta con el id ${only} en data/evaluaciones`);
}
console.log(`Propuestas en data/evaluaciones${only ? ` con el id ${only}` : ''}: ${files.length}`);
const db = dbFrom(args);
const { statements, report } = await planEvaluations(db, files, new Date().toISOString().slice(0, 10));
for (const id of report.created) console.log(`+ ${id}`);
for (const id of report.skipped) console.log(`· ${id}: ya cargada`);
for (const e of report.errors) console.log(`✘ ${e}`);
if (report.errors.length) process.exitCode = 1;
if (args.get('write') !== 'true') { console.log('Simulación: añada --write para cargar (quedan pendientes de aprobación en el panel).'); process.exit(); }
if (statements.length) await db.exec(statements);
console.log(`Cargadas ${report.created.length} propuesta(s), pendientes de revisión en el panel › Evaluaciones.`);
