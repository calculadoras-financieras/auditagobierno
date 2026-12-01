// Fase 13 — Busca candidatos a compromiso en el texto de un documento, SOLO CON REGLAS (sin IA, M-018).
// No toca la base de datos ni publica nada: escribe los candidatos en data/raw/candidatos/ (fuera de Git, porque
// contienen muchas frases del documento) y muestra un resumen. Una persona los revisa después.
// Uso: npm run candidates -w @ag/commitments -- --text data/raw/pp.raw.txt --party pp
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { detectCandidates, splitPages, type ExistingCommitment } from '../src/candidates.ts';
import { loadData } from '../src/load.ts';
import { parseArgs, ROOT } from './common.ts';

const args = parseArgs(process.argv.slice(2));
const textPath = args.get('text');
const party = args.get('party');
if (!textPath || !party) throw new Error('Faltan --text y --party');

const d = loadData(ROOT);
const existing: ExistingCommitment[] = d.commitments.flatMap((c) =>
  [...new Set(c.data.declaraciones.map((s) => s.partido))].map((p) => ({
    code: c.data.codigo,
    party: p,
    quotes: c.data.declaraciones.filter((s) => s.partido === p).map((s) => s.cita),
  })),
);

const raw = readFileSync(resolve(ROOT, textPath), 'utf8');
const found = detectCandidates(splitPages(raw), { party, existing });
const outDir = join(ROOT, 'data', 'raw', 'candidatos');
mkdirSync(outDir, { recursive: true });
const out = join(outDir, `${basename(textPath).replace(/\..*$/, '')}.candidatos.json`);
writeFileSync(out, JSON.stringify({ generado: new Date().toISOString(), metodo: 'reglas', partido: party, texto: textPath, candidatos: found }, null, 2));

const count = <K extends string>(xs: K[]) => Object.entries(xs.reduce<Record<string, number>>((m, k) => ({ ...m, [k]: (m[k] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
const commits = found.filter((c) => c.is_commitment);
console.log(`Documento: ${textPath} · partido: ${party}`);
console.log(`Frases candidatas: ${found.length} (compromisos posibles: ${commits.length}; intenciones: ${found.length - commits.length})`);
console.log('Por tipo:', count(found.map((c) => c.kind)).map(([k, n]) => `${k} ${n}`).join(' · '));
console.log('Por área (compromisos posibles):', count(commits.map((c) => c.category_id ?? 'sin área')).map(([k, n]) => `${k} ${n}`).join(' · '));
const conf = (min: number, max: number) => commits.filter((c) => c.confidence >= min && c.confidence < max).length;
console.log(`Puntuación de las reglas: alta (≥0,7) ${conf(0.7, 1.01)} · media (0,5–0,7) ${conf(0.5, 0.7)} · baja (<0,5) ${conf(0, 0.5)}`);
const dups = commits.filter((c) => c.possible_duplicate_of);
console.log(`Parecidos a compromisos ya registrados: ${dups.length} (${[...new Set(dups.map((c) => c.possible_duplicate_of))].join(', ')})`);
console.log(`Guardado en ${out}`);
