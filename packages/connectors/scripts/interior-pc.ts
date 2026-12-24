// Informe mensual de llegadas irregulares (Interior) en el PC del propietario. Lo usa scripts/windows/informe-interior.ps1.
// No entra en la web del Ministerio (rechaza a los programas, T-061): el propietario descarga el PDF y esto hace el resto.
//   estado    qué toca hoy (no cambia nada)
//   recoger   copia el PDF de Descargas a data/raw/interior, lo lee y comprueba las sumas; si algo falla, lo deja como estaba
//   publicar  sube a GitHub SOLO data/series/interior-llegadas.json. Se llama únicamente cuando el propietario pulsa «Publicar»
// Opciones: --descargas CARPETA · --hoy AAAA-MM-DD (pruebas). Responde siempre con una línea JSON.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, closeSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanName, findReport, nextStep, reportDue } from '../src/interior-inbox.ts';
import { INTERIOR_FILE, InteriorFileSchema, interiorSeriesFromFile } from '../src/interior.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const RAW = join(ROOT, 'data', 'raw', 'interior');
const SERIES = 'data/series/interior-llegadas.json';
const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
const pad = (n: number) => String(n).padStart(2, '0');
const now = new Date();
const today = arg('hoy') ?? `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const downloads = arg('descargas') ?? join(homedir(), 'Downloads');
const corte = reportDue(today);

/** Solo letras ASCII: así Windows PowerShell lee bien los acentos sea cual sea su configuración. */
const say = (o: object) => console.log(JSON.stringify(o).replace(/[\u007f-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`));
const git = (...a: string[]) => {
  const r = spawnSync('git', a, { cwd: ROOT, encoding: 'utf8', timeout: 90_000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
  return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() };
};
const cortes = (text: string) => InteriorFileSchema.parse(JSON.parse(text)).informes.map((i) => i.corte);

function estado() {
  // Publicado = lo que ya está en GitHub: si una subida fallara, el aviso seguiría saliendo.
  const head = git('show', `origin/main:${SERIES}`);
  if (!head.ok) throw new Error('No se puede leer el historial del proyecto (git)');
  return nextStep({
    today, corte, published: cortes(head.out), local: cortes(readFileSync(INTERIOR_FILE, 'utf8')),
    downloads: existsSync(downloads) ? readdirSync(downloads) : [],
  });
}

/** Cifras del informe, tal como se publicarían, para que el propietario las compare con el PDF. */
function cifras() {
  const text = readFileSync(INTERIOR_FILE, 'utf8');
  const f = InteriorFileSchema.parse(JSON.parse(text));
  const i = f.informes.find((x) => x.corte === corte)!;
  const obs = interiorSeriesFromFile(text, 'llegadas-12-meses').observations.find((o) => o.periodStart.startsWith(corte.slice(0, 7)));
  return {
    pdf: join(RAW, i.archivo), total: i.total, maritima: i.maritima, terrestre: i.terrestre, canarias: i.canarias,
    doce_meses: obs?.valueNumeric?.toLocaleString('es-ES', { useGrouping: 'always' }) ?? null, notas: i.notas,
    avisos: [...f.revisiones, ...f.erratas].filter((t) => t.includes(`de ${i.anio} `)),
  };
}

function recoger() {
  const name = findReport(readdirSync(downloads), corte);
  if (!name) throw new Error('El informe no está en Descargas');
  const from = join(downloads, name);
  const fd = openSync(from, 'r'); const b = Buffer.alloc(5); readSync(fd, b, 0, 5, 0); closeSync(fd);
  if (b.toString('latin1') !== '%PDF-') throw new Error('El archivo descargado no es un PDF válido');
  mkdirSync(RAW, { recursive: true });
  const to = join(RAW, cleanName(name));
  const isNew = !existsSync(to);
  if (isNew) copyFileSync(from, to);
  const undo = (msg: string): never => { if (isNew) rmSync(to); throw new Error(msg); };
  const run = (...a: string[]) => spawnSync(process.execPath, [join(ROOT, 'packages/connectors/scripts/interior-extract.ts'), ...a], { cwd: ROOT, encoding: 'utf8', timeout: 90_000 });
  // Primero sin guardar: si el contenido no cuadra o no es de la fecha que dice su nombre, no se toca nada.
  const dry = run();
  if (dry.status !== 0) undo(/Error: (.+)/.exec(dry.stderr ?? '')?.[1] ?? 'No se ha podido leer el informe');
  if (!dry.stdout.includes(`${corte}: las partes suman el total`)) undo('La fecha que figura dentro del informe no coincide con la de su nombre');
  if (run('--write').status !== 0) undo('No se han podido guardar las cifras');
}

function publicar() {
  if (estado() !== 'por_publicar') throw new Error('No hay ningún informe pendiente de publicar');
  const manual = 'Escriba a Claude: «Publica el informe de Interior».';
  if (git('rev-parse', '--abbrev-ref', 'HEAD').out !== 'main') throw new Error(`El proyecto tiene otro trabajo a medias. ${manual}`);
  if (!git('fetch', '-q', 'origin', 'main').ok) throw new Error(`No hay conexión con GitHub. ${manual}`);
  // Si hay trabajo sin subir, no se arrastra: lo sube Claude con autorización.
  if (git('rev-parse', 'HEAD').out !== git('rev-parse', 'origin/main').out) throw new Error(`El proyecto tiene cambios sin subir a GitHub. ${manual}`);
  const c = git('commit', '-q', '-m', `Interior: informe de llegadas irregulares hasta ${corte}, revisado y publicado por el propietario`, '--', SERIES);
  if (!c.ok) throw new Error(`No se ha podido guardar el cambio. ${manual}`);
  if (!git('push', '-q', 'origin', 'main').ok) throw new Error(`Guardado en su PC, pero no se ha podido subir a GitHub. ${manual}`);
}

try {
  const cmd = process.argv[2];
  if (cmd === 'recoger') recoger();
  else if (cmd === 'publicar') publicar();
  else if (cmd !== 'estado') throw new Error('Uso: interior-pc.ts estado | recoger | publicar');
  const e = estado();
  say({ ok: true, estado: e, corte, ...(e === 'por_publicar' ? { cifras: cifras() } : {}) });
} catch (e) {
  say({ ok: false, corte, error: (e as Error).message });
  process.exitCode = 1;
}
