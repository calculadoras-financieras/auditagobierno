// Histórico de la pensión media contributiva (Seguridad Social, estadística mensual de pensiones en vigor).
// Recorre el «Histórico de estadísticas de pensiones publicadas» y la página del último mes en www.seg-social.es
// (robots.txt no lo restringe), descarga los Excel «REG<AAAAMM>.xlsx» que falten en data/raw/seg-social-pensiones/
// (descarga autorizada por el propietario el 02-12-2026; una petición cada 1,5 s), los lee de forma determinista
// (parsePensionesXlsx) y guarda las cifras con su enlace y su huella en data/series/segsocial-pensiones.json.
// Uso: npm run pensiones-extract -w @ag/connectors [-- --write] [-- --offline] (offline: solo los Excel ya descargados)
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchBytes, fetchText } from '../src/http.ts';
import { findRegLinks, parsePensionesXlsx, PENSIONES_BASE, PENSIONES_FILE, PENSIONES_HISTORY_PAGE, PENSIONES_PAGE, PensionesFileSchema, type PensionesEntry, type PensionesFile } from '../src/pensiones.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIR = join(ROOT, 'data', 'raw', 'seg-social-pensiones');
const write = process.argv.includes('--write');
const offline = process.argv.includes('--offline');
const pause = () => new Promise((r) => setTimeout(r, 1500));

const page = async (url: string) => {
  await pause();
  const r = await fetchText('segsocial', url, { accept: 'text/html', timeoutMs: 60_000 });
  if (r.status !== 200) throw new Error(`HTTP ${r.status} en ${url}`);
  return r.text;
};
/** Enlaces internos de una página con su texto visible. */
const links = (html: string) =>
  [...html.matchAll(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({
    url: new URL(m[1]!.replaceAll('&amp;', '&'), PENSIONES_BASE).toString(),
    label: m[2]!.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
  }));

// 1. Enlaces publicados (mes → URL completa del Excel).
const urls = new Map<string, string>();
if (existsSync(PENSIONES_FILE)) for (const e of PensionesFileSchema.parse(JSON.parse(readFileSync(PENSIONES_FILE, 'utf8'))).meses) urls.set(e.mes, e.url);
if (!offline) {
  for (const l of findRegLinks(await page(PENSIONES_PAGE))) urls.set(l.mes, l.url);
  const years = links(await page(PENSIONES_HISTORY_PAGE)).filter((l) => /^A.o \d{4}$/.test(l.label) && l.url.startsWith(`${PENSIONES_HISTORY_PAGE}/`));
  for (const y of years) {
    const enVigor = links(await page(y.url)).find((l) => /contributivas en vigor/i.test(l.label));
    if (!enVigor) { console.log(`· ${y.label}: sin apartado de pensiones en vigor`); continue; }
    const regimen = links(await page(enVigor.url)).find((l) => /reg.menes y clase/i.test(l.label));
    if (!regimen) { console.log(`· ${y.label}: sin tabla por régimen y clase`); continue; }
    const found = findRegLinks(await page(regimen.url));
    console.log(`· ${y.label}: ${found.length} Excel`);
    for (const l of found) if (!urls.has(l.mes)) urls.set(l.mes, l.url);
  }
}

// 2. Descarga de los que falten.
mkdirSync(DIR, { recursive: true });
for (const [mes, url] of [...urls].sort()) {
  const file = join(DIR, `REG${mes.replace('-', '')}.xlsx`);
  if (existsSync(file) || offline) continue;
  await pause();
  const r = await fetchBytes('segsocial', url, { timeoutMs: 60_000 });
  writeFileSync(file, r.bytes);
  console.log(`  descargado ${mes} (${r.bytes.length} bytes)`);
}

// 3. Lectura determinista y comprobaciones.
const meses: PensionesEntry[] = [];
for (const f of readdirSync(DIR).filter((x) => /^REG\d{6}\.xlsx$/.test(x)).sort()) {
  const bytes = new Uint8Array(readFileSync(join(DIR, f)));
  const p = await parsePensionesXlsx(bytes).catch((e: Error) => { throw new Error(`${f}: ${e.message}`); });
  const expected = `${f.slice(3, 7)}-${f.slice(7, 9)}`;
  if (p.mes !== expected) throw new Error(`${f}: el título dice ${p.mes}`);
  const url = urls.get(p.mes);
  if (!url) throw new Error(`${f}: no se conoce el enlace oficial`);
  meses.push({ mes: p.mes, url, sha256: createHash('sha256').update(bytes).digest('hex'), total: p.total, jubilacion: p.jubilacion });
}
// Meses seguidos, sin huecos.
for (let i = 1; i < meses.length; i++) {
  const [y, m] = meses[i - 1]!.mes.split('-').map(Number) as [number, number];
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
  if (meses[i]!.mes !== next) console.log(`⚠ hueco entre ${meses[i - 1]!.mes} y ${meses[i]!.mes}`);
}

const out: PensionesFile = PensionesFileSchema.parse({
  descripcion: 'Pensiones contributivas en vigor de la Seguridad Social (INSS): número, importe mensual y pensión media del total del sistema y de la jubilación, del Excel mensual «REG<AAAAMM>.xlsx» (pensiones según régimen y clase).',
  extraido_el: new Date().toISOString(),
  metodo: 'Hoja «Régimen_clase», primera fila «Total sistema»; grupos «Total pensiones» y «Jubilación» y columnas «Número», «Importe (€)» y «P. media (€/mes)» localizados por su texto. Cifras tal como están guardadas en el fichero; se comprueba que la media = importe ÷ número.',
  meses,
});
console.log(`\n${meses.length} meses (${meses[0]?.mes} … ${meses.at(-1)?.mes})`);
for (const m of meses.slice(-3)) console.log(`  ${m.mes}: total ${Number(m.total.media).toFixed(2)} €/mes · jubilación ${Number(m.jubilacion.media).toFixed(2)} €/mes`);
if (write) {
  mkdirSync(dirname(PENSIONES_FILE), { recursive: true });
  writeFileSync(PENSIONES_FILE, `${JSON.stringify(out, null, 2)}\n`);
  console.log(`Guardado en ${PENSIONES_FILE}`);
} else console.log('(prueba: añada -- --write para guardar)');
