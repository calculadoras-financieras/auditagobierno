// Publicación delegada (decisión M-028): publica las fichas preparadas por el asistente que están «en revisión»,
// por instrucción expresa del propietario, que las revisará después. Cada ficha queda marcada como
// 'publicacion_delegada' (migración 0019) y la web muestra «pendiente de revisión» hasta que una persona la revise.
// La aprobación se registra a nombre de quien la AUTORIZA (--authorizer) con una nota que dice que la hizo el asistente.
// Uso: npm run publish-delegated -w @ag/commitments -- --target local|staging --authorizer u-… [--only PP-VIV-0003,…] [--write]
import { sqlValue } from '@ag/indicators';
import { approveCommitmentSql } from '../src/sync.ts';
import { approveMethodologySql } from '../src/methodology.ts';
import { dbFrom, parseArgs } from './common.ts';

const args = parseArgs(process.argv.slice(2));
const authorizer = args.get('authorizer');
if (!authorizer) throw new Error('Falta --authorizer (el usuario que autoriza la publicación)');
const db = dbFrom(args);
const write = args.get('write') === 'true';
const only = new Set((args.get('only') ?? '').split(',').map((s) => s.trim()).filter(Boolean));
const NOTE = 'Publicada por el asistente por instrucción expresa del propietario (01-12-2026, decisión M-028); pendiente de su revisión';

const [user] = await db.query<{ role: string; active: number }>(`SELECT role, active FROM users WHERE id = ${sqlValue(authorizer)}`);
if (!user || !['editor', 'admin'].includes(user.role) || !user.active) throw new Error(`${authorizer} no es un editor o administrador activo en ${db.label}`);

const rows = await db.query<{ public_code: string; id: string; pending: number | null }>(
  `SELECT c.public_code, c.id,
          (SELECT MAX(m.version) FROM methodologies m WHERE m.commitment_id = c.id
              AND NOT EXISTS (SELECT 1 FROM methodology_approvals a WHERE a.methodology_id = m.id)) AS pending
     FROM commitments c WHERE c.workflow_status = 'en_revision' ORDER BY c.public_code`,
);
const todo = rows.filter((r) => only.size === 0 || only.has(r.public_code));

const sqlFor = (r: { public_code: string; id: string; pending: number | null }): string[] => {
  const id = sqlValue(r.id);
  const u = sqlValue(authorizer);
  const now = `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`;
  return [
    ...(r.pending ? approveMethodologySql(r.public_code, r.pending, authorizer, NOTE) : []),
    ...approveCommitmentSql(r.public_code, authorizer, true, NOTE),
    `INSERT INTO commitment_reviews (commitment_id, kind, user_id, note) VALUES (${id}, 'publicacion_delegada', ${u}, ${sqlValue(NOTE)});`,
    `UPDATE candidates SET status = 'aceptado', reviewed_by = ${u}, reviewed_at = ${now}, review_note = ${sqlValue(`Incluida en ${r.public_code} (publicación delegada, pendiente de revisión)`)}
       WHERE triage_commitment = ${id} AND triage = 'clara' AND status = 'pendiente';`,
    `UPDATE candidates SET status = 'duplicado', possible_duplicate_of = ${id}, reviewed_by = ${u}, reviewed_at = ${now},
            review_note = ${sqlValue(`Declaración relacionada (contexto) de ${r.public_code}`)}
       WHERE triage_commitment = ${id} AND triage = 'vaga' AND status = 'pendiente';`,
  ];
};

console.log(`${db.label}: ${todo.length} fichas en revisión para publicar por delegación (autoriza ${authorizer}).`);
if (!write) { console.log('Simulación: no se ha publicado nada (añada --write).'); process.exit(0); }

const done: string[] = [];
const failed: string[] = [];
const CHUNK = 10;
for (let i = 0; i < todo.length; i += CHUNK) {
  const part = todo.slice(i, i + CHUNK);
  try {
    await db.exec(part.flatMap(sqlFor));
    done.push(...part.map((r) => r.public_code));
  } catch {
    // Algún fallo en el bloque: se reintenta ficha a ficha para publicar las demás y anotar el motivo.
    for (const r of part) {
      const [cur] = await db.query<{ workflow_status: string }>(`SELECT workflow_status FROM commitments WHERE id = ${sqlValue(r.id)}`);
      if (cur?.workflow_status === 'publicado') { done.push(r.public_code); continue; }
      try { await db.exec(sqlFor(r)); done.push(r.public_code); } catch (e) { failed.push(`${r.public_code}: ${(e as Error).message.split('\n').find((l) => /ABORT|Error|error/.test(l)) ?? (e as Error).message.slice(0, 200)}`); }
    }
  }
  console.log(`… ${Math.min(i + CHUNK, todo.length)} de ${todo.length}`);
}
console.log(`Publicadas: ${done.length}. Fallidas: ${failed.length}.${failed.length ? `\n- ${failed.join('\n- ')}` : ''}`);
