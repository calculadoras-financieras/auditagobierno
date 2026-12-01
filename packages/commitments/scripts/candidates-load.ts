// Fase 14 — Carga en la base de datos los candidatos generados por el buscador (`npm run candidates`), como «pendientes».
// No publica nada: los candidatos solo se ven en el panel privado (/admin/candidatos) y los revisa una persona.
// Uso: npm run candidates-load -w @ag/commitments -- --target local|staging --file data/raw/candidatos/pp.candidatos.json --evidence pp-programa-generales-2026
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { sqlValue } from '@ag/indicators';
import { candidateInsertSql, type RuleCandidate } from '../src/candidates.ts';
import { dbFrom, parseArgs, ROOT } from './common.ts';

const args = parseArgs(process.argv.slice(2));
const file = args.get('file');
const evidenceId = args.get('evidence');
if (!file || !evidenceId) throw new Error('Faltan --file y --evidence');
const data = JSON.parse(readFileSync(resolve(ROOT, file), 'utf8')) as { partido: string; metodo: string; candidatos: RuleCandidate[] };
if (data.metodo !== 'reglas') throw new Error('Solo se cargan candidatos generados por reglas (M-018)');

const db = dbFrom(args);
const [ev] = await db.query<{ id: string; approved_at: string | null }>(`SELECT id, approved_at FROM evidences WHERE id = ${sqlValue(evidenceId)}`);
if (!ev?.approved_at) throw new Error(`La evidencia ${evidenceId} no existe o no está aprobada en ${db.label}`);

const id = (c: RuleCandidate) => `cand-${data.partido}-${createHash('sha256').update(`${evidenceId}|${c.page}|${c.quote}`).digest('hex').slice(0, 16)}`;
const statements = data.candidatos.map((c) => candidateInsertSql(id(c), c, { party: data.partido, evidenceId }));
const before = (await db.query<{ n: number }>(`SELECT COUNT(*) AS n FROM candidates WHERE evidence_id = ${sqlValue(evidenceId)}`))[0]?.n ?? 0;
for (let i = 0; i < statements.length; i += 200) await db.exec(statements.slice(i, i + 200));
const after = (await db.query<{ n: number }>(`SELECT COUNT(*) AS n FROM candidates WHERE evidence_id = ${sqlValue(evidenceId)}`))[0]?.n ?? 0;
console.log(`${db.label}: ${after - before} candidatos nuevos (ya había ${before}); total de este documento: ${after}.`);
