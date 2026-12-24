// Aplica correcciones públicas de citas ya publicadas, preparadas en data/correcciones/<fecha>.json, a nombre de la
// persona que las APROBÓ (editor o administrador). Solo se usa después de que el propietario las apruebe expresamente.
// Cada corrección: fila pública en `corrections` (qué decía, qué dice y por qué) + cambio de la cita + historial,
// en la misma operación (la base de datos rechaza el cambio sin la corrección). También actualiza el archivo de data/.
// La cita nueva debe estar LITERALMENTE en esa página del programa.
// Tipos: corregir una cita («declaracion»), añadir una cita que faltaba («cita_nueva») o corregir el rótulo del plazo («campo»: «plazo»).
// Uso: npm run apply-corrections -w @ag/commitments -- --target local|staging --file data/correcciones/….json --approver u-… [--write]
import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { sqlValue } from '@ag/indicators';
import { cleanText, joinPages, splitPages } from '../src/candidates.ts';
import { dbFrom, parseArgs, ROOT } from './common.ts';

interface Item { codigo: string; declaracion: string; partido: string; pagina: number; pagina_fin?: number; valor: string; motivo: string; cita_nueva?: string; campo?: 'plazo' }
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
const files = new Map<string, any>();
/** Archivo de data/ ya leído: una ficha puede tener varias correcciones en el mismo lote. */
const fileOf = (codigo: string) => {
  const path = `data/compromisos/${codigo.split('-')[0]!.toLowerCase()}/${codigo}.json`;
  if (!files.has(path)) files.set(path, JSON.parse(readFileSync(resolve(ROOT, path), 'utf8')));
  return files.get(path);
};
const now = `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`;
const correction = (entity: string, id: string, was: string, is: string, reason: string) =>
  `INSERT INTO corrections (id, entity, entity_id, what_was, what_is, reason, approved_by) VALUES (${sqlValue(randomUUID())}, ${sqlValue(entity)}, ${sqlValue(id)}, ${sqlValue(was)}, ${sqlValue(is)}, ${sqlValue(reason)}, ${sqlValue(approver)});`;
const audit = (entity: string, id: string, reason: string) =>
  `INSERT INTO audit_log (actor, action, entity, entity_id, note) VALUES (${sqlValue(approver)}, 'corregir', ${sqlValue(entity)}, ${sqlValue(id)}, ${sqlValue(`Corrección aprobada por el propietario en la conversación. ${reason}`)});`;
for (const it of data.correcciones) {
  if (it.campo || it.cita_nueva) {
    if (it.motivo.trim().length < 10) throw new Error(`${it.codigo}: falta el motivo`);
    const cid = it.codigo.toLowerCase();
    const [c] = await db.query<{ deadline_text: string | null; status: string }>(`SELECT deadline_text, workflow_status AS status FROM commitments WHERE id = ${sqlValue(cid)}`);
    if (!c || c.status !== 'publicado') throw new Error(`${it.codigo}: no existe o no está publicado`);
    const json = fileOf(it.codigo);
    if (it.campo === 'plazo') {
      json.plazo_texto = it.valor;
      if (c.deadline_text === it.valor) { console.log(`${it.codigo}: el plazo ya estaba corregido en ${db.label}`); continue; }
      sql.push(
        correction('commitments', cid, `Plazo: ${c.deadline_text ?? 'no se fijó plazo'}`, `Plazo: ${it.valor}`, it.motivo),
        `UPDATE commitments SET deadline_text = ${sqlValue(it.valor)}, updated_by = ${sqlValue(approver)}, updated_at = ${now} WHERE id = ${sqlValue(cid)};`,
        audit('commitments', cid, it.motivo),
      );
      continue;
    }
    if (!it.cita_nueva) throw new Error(`${it.codigo}: campo no admitido`);
    const text = joinPages(it.pagina_fin ? [page(it.partido, it.pagina), page(it.partido, it.pagina_fin)] : [page(it.partido, it.pagina)]);
    if (!text.includes(norm(it.valor))) throw new Error(`${it.codigo}: la cita nueva no está literalmente en la página ${it.pagina}`);
    const base = json.declaraciones.find((d: { partido: string }) => d.partido === it.partido);
    if (!json.declaraciones.some((d: { id: string }) => d.id === it.cita_nueva)) {
      const { pagina_fin: _drop, ...rest } = base;
      json.declaraciones.push({ ...rest, id: it.cita_nueva, cita: it.valor, pagina: it.pagina, ...(it.pagina_fin ? { pagina_fin: it.pagina_fin } : {}), extraido_por: 'humano', confianza: null });
    }
    const sid = `${cid}--${it.cita_nueva}`;
    if ((await db.query(`SELECT id FROM statements WHERE id = ${sqlValue(sid)}`)).length) { console.log(`${it.codigo}: la cita ya estaba añadida en ${db.label}`); continue; }
    sql.push(
      correction('commitments', cid, 'Faltaba una cita', `Cita añadida (${it.pagina_fin ? `páginas ${it.pagina}–${it.pagina_fin}` : `página ${it.pagina}`}): «${it.valor}»`, it.motivo),
      `INSERT INTO statements (id, commitment_id, party_id, quote_text, statement_kind, condition_text, statement_date, place, context, evidence_id, page_number, page_end, time_start_seconds, extracted_by, extraction_confidence, verification_status, created_by, approved_by, approved_at)
        SELECT ${sqlValue(sid)}, commitment_id, party_id, ${sqlValue(it.valor)}, statement_kind, condition_text, statement_date, place, context, evidence_id, ${it.pagina}, ${it.pagina_fin ?? 'NULL'}, NULL, 'humano', NULL, verification_status, 'system:importacion-datos', ${sqlValue(approver)}, ${now}
          FROM statements WHERE id = ${sqlValue(`${cid}--${base.id}`)};`,
      audit('commitments', cid, it.motivo),
    );
    continue;
  }
  if (!page(it.partido, it.pagina).includes(norm(it.valor))) throw new Error(`${it.codigo}: la cita nueva no está literalmente en la página ${it.pagina}`);
  if (it.motivo.trim().length < 10) throw new Error(`${it.codigo}: falta el motivo`);
  const sid = `${it.codigo.toLowerCase()}--${it.declaracion}`;
  const [s] = await db.query<{ quote_text: string; acronym: string; status: string }>(
    `SELECT s.quote_text, p.acronym, c.workflow_status AS status FROM statements s JOIN parties p ON p.id = s.party_id JOIN commitments c ON c.id = s.commitment_id WHERE s.id = ${sqlValue(sid)}`);
  if (!s) throw new Error(`${it.codigo}: no existe la cita ${sid}`);
  const decl = fileOf(it.codigo).declaraciones.find((d: { id: string }) => d.id === it.declaracion);
  decl.cita = it.valor;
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
for (const [path, json] of files) writeFileSync(resolve(ROOT, path), `${JSON.stringify(json, null, 2)}\n`);
console.log('Aplicadas y archivos de data/ actualizados.');
