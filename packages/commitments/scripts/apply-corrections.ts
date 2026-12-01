// Aplica correcciones públicas de citas ya publicadas, preparadas en data/correcciones/<fecha>.json, a nombre de la
// persona que las APROBÓ (editor o administrador). Solo se usa después de que el propietario las apruebe expresamente.
// Cada corrección: fila pública en `corrections` (qué decía, qué dice y por qué) + cambio de la cita + historial,
// en la misma operación (la base de datos rechaza el cambio sin la corrección). También actualiza el archivo de data/.
// La cita nueva debe estar LITERALMENTE en esa página del programa.
// Uso: npm run apply-corrections -w @ag/commitments -- --target local|staging --file data/correcciones/….json --approver u-… [--write]
import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { sqlValue } from '@ag/indicators';
import { cleanText, splitPages } from '../src/candidates.ts';
import { dbFrom, parseArgs, ROOT } from './common.ts';

interface Item { codigo: string; declaracion: string; partido: string; pagina: number; valor: string; motivo: string }
const args = parseArgs(process.argv.slice(2));
const file = args.get('file');
const approver = args.get('approver');
if (!file || !approver) throw new Error('Faltan --file y --approver');
const data = JSON.parse(readFileSync(resolve(ROOT, file), 'utf8')) as { correcciones: Item[] };
const write = args.get('write') === 'true';
const db = dbFrom(args);

const norm = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim();
const page = (p: string, n: number) => norm(cleanText(splitPages(readFileSync(resolve(ROOT, `data/raw/${p}.raw.txt`), 'utf8')).find((x) => x.page === n)?.text ?? ''));

const [user] = await db.query<{ id: string; role: string; active: number }>(`SELECT id, role, active FROM users WHERE id = ${sqlValue(approver)}`);
if (!user || !['editor', 'admin'].includes(user.role) || !user.active) throw new Error(`${approver} no es un editor o administrador activo en ${db.label}`);

const sql: string[] = [];
const files: { path: string; json: { declaraciones: { id: string; cita: string }[] } }[] = [];
for (const it of data.correcciones) {
  if (!page(it.partido, it.pagina).includes(norm(it.valor))) throw new Error(`${it.codigo}: la cita nueva no está literalmente en la página ${it.pagina}`);
  if (it.motivo.trim().length < 10) throw new Error(`${it.codigo}: falta el motivo`);
  const sid = `${it.codigo.toLowerCase()}--${it.declaracion}`;
  const [s] = await db.query<{ quote_text: string; acronym: string; status: string }>(
    `SELECT s.quote_text, p.acronym, c.workflow_status AS status FROM statements s JOIN parties p ON p.id = s.party_id JOIN commitments c ON c.id = s.commitment_id WHERE s.id = ${sqlValue(sid)}`);
  if (!s) throw new Error(`${it.codigo}: no existe la cita ${sid}`);
  const path = `data/compromisos/${it.codigo.split('-')[0]!.toLowerCase()}/${it.codigo}.json`;
  const json = JSON.parse(readFileSync(resolve(ROOT, path), 'utf8'));
  const decl = json.declaraciones.find((d: { id: string }) => d.id === it.declaracion);
  decl.cita = it.valor;
  files.push({ path, json });
  if (s.quote_text === it.valor) { console.log(`${it.codigo}: ya estaba corregida en ${db.label}`); continue; }
  if (s.status !== 'publicado') {
    sql.push(`UPDATE statements SET quote_text = ${sqlValue(it.valor)}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ${sqlValue(sid)};`);
    continue;
  }
  sql.push(
    `INSERT INTO corrections (id, entity, entity_id, what_was, what_is, reason, approved_by) VALUES (${sqlValue(randomUUID())}, 'statements', ${sqlValue(sid)}, ${sqlValue(`Cita de ${s.acronym}: «${s.quote_text}»`)}, ${sqlValue(`Cita de ${s.acronym}: «${it.valor}»`)}, ${sqlValue(it.motivo)}, ${sqlValue(approver)});`,
    `UPDATE statements SET quote_text = ${sqlValue(it.valor)}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ${sqlValue(sid)};`,
    `INSERT INTO audit_log (actor, action, entity, entity_id, note) VALUES (${sqlValue(approver)}, 'corregir', 'statements', ${sqlValue(sid)}, ${sqlValue(`Corrección aprobada por el propietario en la conversación. ${it.motivo}`)});`,
  );
}
console.log(`${db.label}: ${sql.length} sentencias preparadas para ${data.correcciones.length} correcciones (aprobador ${approver}).`);
if (!write) { console.log('Simulación: no se ha escrito nada (añada --write).'); process.exit(0); }
if (sql.length) await db.exec(sql);
for (const f of files) writeFileSync(resolve(ROOT, f.path), `${JSON.stringify(f.json, null, 2)}\n`);
console.log('Aplicadas y archivos de data/ actualizados.');
