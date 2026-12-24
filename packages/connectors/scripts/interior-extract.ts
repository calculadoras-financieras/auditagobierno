// Extrae las cifras de llegadas irregulares de los informes quincenales del Ministerio del Interior (descargados por el
// propietario en data/raw/interior/, guía 06) y las guarda en data/series/interior-llegadas.json.
// Proceso determinista: pdftotext -layout y cada cifra localizada por el título de su sección (ver src/interior.ts).
// Comprobaciones: (1) en cada informe, las partes suman el total (rutas marítimas, Ceuta + Melilla, mar + tierra);
// (2) la columna del año anterior coincide con el informe anterior del mismo día; si no coincide, es una revisión del
// Ministerio y se anota (la cifra más reciente prevalece).
// Uso: npm run interior-extract -w @ag/connectors [-- --write]
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkReportSums, extractNotes, INTERIOR_FILE, InteriorFileSchema, parseInteriorReport, type InteriorFile, type InteriorInforme } from '../src/interior.ts';
import { esNumber } from '../src/sanidad.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIR = join(ROOT, 'data', 'raw', 'interior');

function pdftotext(): string {
  for (const c of [process.env['PDFTOTEXT'], 'pdftotext', 'C:/Program Files/Git/ucrt64/bin/pdftotext.exe', 'C:/Program Files/Git/mingw64/bin/pdftotext.exe']) {
    if (c && !spawnSync(c, ['-v']).error) return c;
  }
  throw new Error('No se encuentra pdftotext (indique su ruta en la variable PDFTOTEXT)');
}
const bin = pdftotext();

const informes: InteriorInforme[] = [];
const erratas: string[] = [];
const badPrev = new Set<string>();
for (const file of readdirSync(DIR).filter((f) => /\.pdf$/i.test(f)).sort()) {
  const pdf = join(DIR, file);
  const r = spawnSync(bin, ['-layout', '-enc', 'UTF-8', pdf, '-'], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`pdftotext falló con ${file}: ${r.stderr}`);
  const p = parseInteriorReport(r.stdout);
  const fails = checkReportSums(p);
  // Las cifras del año del informe deben cuadrar siempre; si no, se detiene todo.
  const own = fails.filter((f) => f.col === 0);
  if (own.length) throw new Error(`${file}: ${own.map((f) => f.msg).join('; ')}`);
  // La columna del año anterior es una repetición del informe previo: si no cuadra, es una errata de este informe y se anota.
  for (const f of fails.filter((x) => x.col === 1)) erratas.push(`${file}, columna del año anterior: ${f.msg}. Errata del informe; se usa la cifra del informe del año anterior.`);
  if (fails.some((f) => f.col === 1)) badPrev.add(file);
  const v = p.values;
  const sumPair = (a: [string, string], b: [string, string]): [string, string] =>
    [String(esNumber(a[0]) + esNumber(b[0])), String(esNumber(a[1]) + esNumber(b[1]))];
  informes.push({
    archivo: file, sha256: createHash('sha256').update(readFileSync(pdf)).digest('hex'), anio: p.year, corte: p.corte,
    total: v.total, maritima: v.maritima, terrestre: v.terrestre, canarias: v.canarias, peninsula_baleares: v.peninsula_baleares,
    ceuta_melilla_mar: sumPair(v.ceuta_mar, v.melilla_mar),
    columna_anterior_fiable: !fails.some((f) => f.col === 1),
    notas: extractNotes(spawnSync(bin, ['-raw', '-enc', 'UTF-8', pdf, '-'], { encoding: 'utf8' }).stdout),
  });
  console.log(`✔ ${p.corte}: las partes suman el total (${v.total[0]}; año anterior ${v.total[1]})`);
}
informes.sort((a, b) => a.corte.localeCompare(b.corte));
if (new Set(informes.map((i) => i.corte)).size !== informes.length) throw new Error('Hay dos informes con la misma fecha');

// Columna del año anterior frente al informe anterior del mismo día: coincidencia o revisión del Ministerio.
const revisiones: string[] = [];
for (const i of informes) {
  const prev = informes.find((x) => x.corte === `${i.anio - 1}${i.corte.slice(4)}`);
  if (!prev) { console.log(`· ${i.corte}: sin el informe del mismo día del año anterior (no se puede cruzar)`); continue; }
  for (const k of ['total', 'maritima', 'terrestre', 'canarias', 'peninsula_baleares', 'ceuta_melilla_mar'] as const) {
    if (i[k][1] !== prev[k][0]) {
      const d = esNumber(i[k][1]) - esNumber(prev[k][0]);
      if (badPrev.has(i.archivo)) {
        erratas.push(`${prev.corte} (${k}): el informe de ${i.anio} repite ${i[k][1]} donde el de ${prev.anio} dice ${prev[k][0]}; como sus sumas no cuadran, se toma como errata y prevalece ${prev[k][0]}.`);
        continue;
      }
      revisiones.push(`${prev.corte} (${k}): el informe de ${prev.anio} decía ${prev[k][0]} y el de ${i.anio} da ${i[k][1]} (${d > 0 ? '+' : ''}${d}); prevalece la cifra más reciente.`);
    }
  }
}
for (const r of revisiones) console.log(`↻ Revisión del Ministerio: ${r}`);
for (const e of erratas) console.log(`⚠ Errata en un informe: ${e}`);

const out: InteriorFile = InteriorFileSchema.parse({
  descripcion: 'Inmigrantes llegados a España de forma irregular, acumulado desde el 1 de enero, según los informes quincenales del Ministerio del Interior (datos provisionales).',
  extraido_el: new Date().toISOString(),
  metodo: `pdftotext -layout; cada cifra localizada por el título de su sección; en los ${informes.length} informes las partes suman el total; columna del año anterior cruzada con el informe anterior (${revisiones.length} revisiones anotadas).`,
  revisiones,
  erratas,
  informes,
});
console.table(out.informes.map((i) => ({ corte: i.corte, total: i.total[0], 'año anterior': i.total[1], marítima: i.maritima[0], terrestre: i.terrestre[0], canarias: i.canarias[0] })));
if (process.argv.includes('--write')) {
  if (!existsSync(dirname(INTERIOR_FILE))) mkdirSync(dirname(INTERIOR_FILE), { recursive: true });
  writeFileSync(INTERIOR_FILE, JSON.stringify(out, null, 2) + '\n', 'utf8');
  console.log(`Escrito ${INTERIOR_FILE}`);
} else console.log('Simulación: añada --write para guardar.');
