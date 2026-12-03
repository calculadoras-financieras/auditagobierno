// Extrae las cifras nacionales de lista de espera quirúrgica de los informes PDF del Ministerio de Sanidad
// (descargados con autorización del propietario en data/raw/sanidad/) y las guarda en data/series/sanidad-listas-espera.json.
// Proceso determinista: texto de la página 3 con pdftotext -raw, fila «TOTAL» de la tabla de especialidades.
// Comprobación: las diferencias que publica cada informe deben cuadrar con el informe del mismo corte del año anterior.
// Uso: npm run sanidad-extract -w @ag/connectors [-- --write]
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esNumber, parseSisleTotals, SANIDAD_FILE, SanidadFileSchema, type SanidadFile, type SisleTotals } from '../src/sanidad.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIR = join(ROOT, 'data', 'raw', 'sanidad');
const BASE = 'https://www.sanidad.gob.es/estadEstudios/estadisticas/inforRecopilaciones/docs/';
const PAGE = 3;
/** Notas públicas sobre informes concretos (verificadas en la web del Ministerio). */
const NOTAS: Record<string, string> = {
  'LISTAS_PUBLICACION_Dic_2025_rectificado.pdf': 'Versión rectificada publicada por el Ministerio el 24-09-2026 por la corrección de los datos de Castilla-La Mancha (nota aclaratoria del Ministerio).',
  'LISTAS_PUBLICACION_jun2026.pdf': 'La diferencia con diciembre de 2025 que publica este informe (+43.750 pacientes) está calculada con la cifra inicial de diciembre (853.509), no con la rectificada (853.740) que usa esta web.',
};
const MONTHS: Record<string, string> = { junio: '06', diciembre: '12' };

function pdftotext(): string {
  for (const c of [process.env['PDFTOTEXT'], 'pdftotext', 'C:/Program Files/Git/mingw64/bin/pdftotext.exe']) {
    if (c && !spawnSync(c, ['-v']).error) return c;
  }
  throw new Error('No se encuentra pdftotext (indique su ruta en la variable PDFTOTEXT)');
}
const bin = pdftotext();
const text = (pdf: string, first: number, last: number) => {
  const r = spawnSync(bin, ['-raw', '-enc', 'UTF-8', '-f', String(first), '-l', String(last), pdf, '-'], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`pdftotext falló con ${pdf}: ${r.stderr}`);
  return r.stdout;
};

const rows: { file: string; corte: string; sha256: string; t: SisleTotals }[] = [];
for (const file of readdirSync(DIR).filter((f) => /^LISTAS_PUBLICACION_.*\.pdf$/i.test(f)).sort()) {
  const pdf = join(DIR, file);
  const head = text(pdf, 1, 1);
  const m = /Situaci.n a (30|31) de (junio|diciembre) de (\d{4})/i.exec(head);
  if (!m) throw new Error(`${file}: no se encuentra la fecha de corte en la portada`);
  const corte = `${m[3]}-${MONTHS[m[2]!.toLowerCase()]}-${m[1]}`;
  const t = parseSisleTotals(text(pdf, PAGE, PAGE));
  const sha256 = createHash('sha256').update(readFileSync(pdf)).digest('hex');
  rows.push({ file, corte, sha256, t });
}
rows.sort((a, b) => a.corte.localeCompare(b.corte));
if (new Set(rows.map((r) => r.corte)).size !== rows.length) throw new Error('Hay dos informes con el mismo corte');

// Comprobación cruzada con el informe del mismo corte del año anterior.
let checks = 0;
for (const r of rows) {
  const prevCorte = `${Number(r.corte.slice(0, 4)) - 1}${r.corte.slice(4)}`;
  const prev = rows.find((x) => x.corte === prevCorte);
  if (!prev) { console.log(`· ${r.corte}: sin informe del año anterior en la carpeta (no se puede cruzar)`); continue; }
  const dPac = esNumber(r.t.pacientes) - esNumber(prev.t.pacientes);
  if (!r.t.diferencias_pacientes.map(esNumber).includes(dPac)) throw new Error(`${r.corte}: la diferencia de pacientes publicada no cuadra con ${prevCorte} (${dPac})`);
  if (r.t.diferencia_tiempo !== null) {
    const dT = Math.round((esNumber(r.t.tiempo_medio_dias) - esNumber(prev.t.tiempo_medio_dias)) * 10) / 10;
    // Desde junio de 2026 el Ministerio publica los días sin decimales y redondea también la diferencia (124 − 118,6 → 5):
    // entonces se admite medio día de margen; con decimales, solo el redondeo de una décima.
    const tol = r.t.tiempo_medio_dias.includes(',') ? 0.05 : 0.5;
    if (Math.abs(dT - esNumber(r.t.diferencia_tiempo)) > tol) throw new Error(`${r.corte}: la diferencia de tiempo medio publicada (${r.t.diferencia_tiempo}) no cuadra con ${prevCorte} (${dT})`);
  }
  checks++;
  console.log(`✔ ${r.corte}: cuadra con ${prevCorte} (pacientes ${dPac >= 0 ? '+' : ''}${dPac})`);
}

const out: SanidadFile = SanidadFileSchema.parse({
  descripcion: 'Lista de espera quirúrgica del SNS: cifras nacionales (fila TOTAL de la tabla por especialidades) de los informes SISLE-SNS del Ministerio de Sanidad.',
  extraido_el: new Date().toISOString(),
  metodo: `pdftotext -raw de la página ${PAGE} y fila «TOTAL»; ${checks} informes cruzados con el del año anterior (diferencias publicadas).`,
  informes: rows.map((r) => ({
    corte: r.corte, url: BASE + r.file, pagina: PAGE, sha256: r.sha256, nota: NOTAS[r.file] ?? null,
    pacientes: r.t.pacientes, tasa_por_1000: r.t.tasa_por_1000, porcentaje_mas_6_meses: r.t.porcentaje_mas_6_meses, tiempo_medio_dias: r.t.tiempo_medio_dias,
  })),
});
console.table(out.informes.map((i) => ({ corte: i.corte, pacientes: i.pacientes, 'tasa/1000': i.tasa_por_1000, '% >6 meses': i.porcentaje_mas_6_meses, 'días': i.tiempo_medio_dias })));
if (process.argv.includes('--write')) {
  if (!existsSync(dirname(SANIDAD_FILE))) mkdirSync(dirname(SANIDAD_FILE), { recursive: true });
  writeFileSync(SANIDAD_FILE, JSON.stringify(out, null, 2) + '\n', 'utf8');
  console.log(`Escrito ${SANIDAD_FILE}`);
} else console.log('Simulación: añada --write para guardar.');
