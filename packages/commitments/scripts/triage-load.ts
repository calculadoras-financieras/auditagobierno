// Carga en la base de datos la preselección de un lote (data/preseleccion/<lote>.triage.json, creada por prepare-batch).
// Solo clasifica frases PENDIENTES (clara / dudosa / vaga): no revisa, no acepta ni publica nada (M-025).
// Antes hay que cargar las fichas del lote con `npm run sync` (la base de datos exige que la ficha exista y sea del
// mismo partido). Uso: npm run triage-load -w @ag/commitments -- --target local|staging --file data/preseleccion/lote-02-vivienda.triage.json
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { sqlValue } from '@ag/indicators';
import { dbFrom, parseArgs, ROOT } from './common.ts';

const args = parseArgs(process.argv.slice(2));
const file = args.get('file');
if (!file) throw new Error('Falta --file');
const data = JSON.parse(readFileSync(resolve(ROOT, file), 'utf8')) as {
  lote: string;
  frases: { id: string; triage: 'clara' | 'dudosa' | 'vaga'; ficha: string | null; nota: string | null; existente?: string }[];
};
const db = dbFrom(args);

const ids = data.frases.map((f) => sqlValue(f.id)).join(', ');
const found = await db.query<{ id: string; status: string }>(`SELECT id, status FROM candidates WHERE id IN (${ids})`);
const status = new Map(found.map((r) => [r.id, r.status]));
const missing = data.frases.filter((f) => !status.has(f.id));
if (missing.length) throw new Error(`${missing.length} frases del lote no están en ${db.label} (¿falta cargar los candidatos?): ${missing.slice(0, 3).map((m) => m.id).join(', ')}…`);

const pending = data.frases.filter((f) => status.get(f.id) === 'pendiente');
// «existente»: frase de una promesa ya publicada; se marca como posible duplicado para que la bandeja ofrezca
// el botón «Es otra declaración de…» (la decisión sigue siendo del propietario).
const sql = pending.map((f) =>
  `UPDATE candidates SET triage = ${sqlValue(f.triage)}, triage_note = ${sqlValue(f.nota)}, triage_commitment = ${f.ficha ? sqlValue(f.ficha.toLowerCase()) : 'NULL'}${f.existente ? `, possible_duplicate_of = ${sqlValue(f.existente.toLowerCase())}` : ''} WHERE id = ${sqlValue(f.id)} AND status = 'pendiente';`);
for (let i = 0; i < sql.length; i += 100) await db.exec(sql.slice(i, i + 100));
console.log(`${db.label}: lote ${data.lote}: ${pending.length} frases clasificadas (${data.frases.length - pending.length} ya estaban revisadas y no se tocan).`);
