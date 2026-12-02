// Carga los hitos de una legislatura (data/legislaturas/<ID>.json) con su fuente oficial y la aprobación de una persona.
// Solo inserta: un hito ya cargado no se toca; para cambiarlo se añade una entrada nueva con «revisa»: <id anterior>.
// SOLO se ejecuta con --write cuando el propietario ha aprobado las fechas.
// Uso: npm run legislature -w @ag/commitments -- --target local|staging --file data/legislaturas/XVI.json --user u-propietario [--reference] [--write]
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';
import { sqlValue } from '@ag/indicators';
import { dbFrom, parseArgs, ROOT } from './common.ts';

const Hito = z.object({
  id: z.string().regex(/^[a-z0-9-]{3,60}$/),
  tipo: z.enum(['convocatoria', 'elecciones', 'constitucion_cortes', 'investidura', 'toma_posesion', 'disolucion']),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  estado: z.enum(['previsto', 'ocurrido']),
  descripcion: z.string().min(10).max(500),
  fuente_titulo: z.string().min(10),
  fuente_url: z.string().url().startsWith('https://'),
  fuente_ref: z.string().nullable().optional(),
  revisa: z.string().optional(),
}).strict();
const File = z.object({
  legislatura: z.object({ id: z.string().regex(/^[IVXL]+$/), numero: z.number().int().min(1), notas: z.string() }).strict(),
  hitos: z.array(Hito).min(1),
}).strict();

const args = parseArgs(process.argv.slice(2));
const file = args.get('file');
const user = args.get('user');
if (!file || !user) throw new Error('Faltan --file o --user');
const data = File.parse(JSON.parse(readFileSync(resolve(ROOT, file), 'utf8')));
const db = dbFrom(args);
const L = data.legislatura;
const existing = new Set((await db.query<{ id: string }>(`SELECT id FROM legislature_events WHERE legislature_id = ${sqlValue(L.id)}`)).map((r) => r.id));
const hasLeg = (await db.query(`SELECT id FROM legislatures WHERE id = ${sqlValue(L.id)}`)).length > 0;
const now = new Date().toISOString();
const statements: string[] = [];
if (!hasLeg) {
  statements.push(`INSERT INTO legislatures (id, number, notes) VALUES (${sqlValue(L.id)}, ${L.numero}, ${sqlValue(L.notas)});`);
  console.log(`Legislatura ${L.id}: nueva (sin verificar hasta la toma de posesión)`);
}
for (const h of data.hitos) {
  if (existing.has(h.id)) { console.log(`· ${h.id}: ya cargado`); continue; }
  statements.push(`INSERT INTO legislature_events (id, legislature_id, kind, event_date, status, description, source_title, source_url, source_ref, revision_of, approved_by, approved_at) VALUES (${[
    h.id, L.id, h.tipo, h.fecha, h.estado, h.descripcion, h.fuente_titulo, h.fuente_url, h.fuente_ref ?? null, h.revisa ?? null, user, now,
  ].map(sqlValue).join(', ')});`);
  console.log(`+ ${h.id}: ${h.tipo} ${h.fecha} (${h.estado})`);
}
if (args.get('reference') === 'true') {
  statements.push(`UPDATE settings SET value = ${sqlValue(L.id)} WHERE key = 'legislatura_referencia' AND value = '';`);
  console.log(`Legislatura de referencia: ${L.id} (si no había otra)`);
}
if (args.get('write') !== 'true') { console.log('Simulación: no se ha escrito nada (añada --write).'); process.exit(0); }
if (statements.length) await db.exec(statements);
console.log(`Escrito en ${args.get('target') ?? 'local'}: ${statements.length} instrucción(es).`);
