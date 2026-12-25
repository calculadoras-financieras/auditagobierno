// El parte diario: qué hay nuevo que mirar. No usa IA y solo lee la base de datos (docs/18-agentes.md).
// Uso: npm run parte -w @ag/commitments -- --target staging             muestra lo nuevo
//      npm run parte -w @ag/commitments -- --target staging --contado   da por contado lo que mostró el último parte
import { execFile } from 'node:child_process';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { todayMadrid } from '@ag/core/deadlines';
import { emptyMemory, markTold, readParte, refreshMemory, renderParte, type ParteMemory, type ParteSources, type WorkflowRun } from '../src/parte.ts';
import { dbFrom, parseArgs, ROOT } from './common.ts';

const args = parseArgs(process.argv.slice(2));
const target = args.get('target') ?? 'local';
if (target !== 'local' && target !== 'staging') throw new Error('El parte solo mira la base local o la de pruebas (--target local|staging)');

const DIR = join(ROOT, '.agentes');
const FILE = join(DIR, `parte-${target}.json`);
function load(): ParteMemory {
  let text: string;
  try { text = readFileSync(FILE, 'utf8'); } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return emptyMemory();
    throw e;
  }
  try {
    const m = JSON.parse(text) as ParteMemory;
    if (m && typeof m.told === 'object' && m.told) return { told: m.told, last: m.last ?? null };
  } catch { /* se trata abajo */ }
  console.log('Aviso: la memoria del parte está dañada; se empieza de cero y todo saldrá como nuevo.');
  return emptyMemory();
}
function save(m: ParteMemory) {
  mkdirSync(DIR, { recursive: true });
  writeFileSync(`${FILE}.tmp`, `${JSON.stringify(m, null, 2)}\n`, 'utf8');
  renameSync(`${FILE}.tmp`, FILE);
}

const mem = load();
if (args.get('contado') === 'true') {
  if (!mem.last) console.log('No hay ningún parte por dar por contado.');
  else {
    const r = markTold(mem, new Date().toISOString().slice(0, 10));
    save(r.mem);
    console.log(`Dado por contado: ${r.count} novedad(es) del parte de ${mem.last.at}.`);
  }
} else {
  const run = promisify(execFile);
  const src: ParteSources = {
    queryAll: (sqls) => dbFrom(new Map([['target', target]])).queryAll(sqls),
    async runs(w) {
      try {
        const { stdout } = await run('gh', ['run', 'list', '--workflow', w.file, '--branch', 'main', '--limit', '10', '--json', 'status,conclusion,createdAt,url'], { cwd: ROOT, timeout: 30_000, windowsHide: true });
        return JSON.parse(stdout) as WorkflowRun[];
      } catch (e) { throw new Error((e as { stderr?: string }).stderr?.trim() || (e as Error).message); }
    },
  };
  const now = new Date();
  const reading = await readParte(src, now, todayMadrid(now));
  const at = now.toLocaleString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'short' });
  const next = refreshMemory(mem, reading, at);
  save(next);
  console.log(renderParte(reading, next, `PARTE del ${at} · base de datos: ${target === 'staging' ? 'pruebas' : 'local'}`));
}
