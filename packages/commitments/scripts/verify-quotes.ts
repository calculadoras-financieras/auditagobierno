// Auditoría de citas: comprueba que TODAS las citas de las fichas (data/compromisos) aparecen literalmente en la página
// indicada del programa electoral (texto extraído con pdftotext en data/raw/<partido>.raw.txt) y que el PDF guardado
// tiene la misma huella (sha256) que su ficha de evidencia. Solo lee. Uso: npm run verify-quotes -w @ag/commitments
// Requisito: data/raw/<partido>.raw.txt (pdftotext del PDF del programa; fuera de Git).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanText, splitPages } from '../src/candidates.ts';
import { loadData } from '../src/load.ts';
import { ROOT } from './common.ts';

const norm = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
const PROGRAMS: Record<string, { party: string; pdf: string }> = {
  'pp-programa-generales-2026': { party: 'pp', pdf: 'data/raw/pp-programa-2026.pdf' },
  'vox-programa-generales-2026': { party: 'vox', pdf: 'data/raw/vox-programa-2026.pdf' },
};

const pages = new Map<string, Map<number, string>>();
function pageText(party: string, page: number): string | null {
  if (!pages.has(party)) {
    const m = new Map<number, string>();
    for (const file of [`data/raw/${party}.raw.txt`, `data/raw/${party}.txt`]) {
      if (!existsSync(resolve(ROOT, file))) continue;
      for (const pg of splitPages(readFileSync(resolve(ROOT, file), 'utf8'))) m.set(pg.page, `${m.get(pg.page) ?? ''} ${norm(cleanText(pg.text))}`);
    }
    pages.set(party, m);
  }
  const m = pages.get(party)!;
  return m.size === 0 ? null : (m.get(page) ?? '');
}

const d = loadData(ROOT);
let problems = 0;

// 1. Huella de los PDF guardados frente a su ficha de evidencia.
for (const e of d.evidences) {
  const prog = PROGRAMS[e.data.id];
  if (!prog) continue;
  const path = resolve(ROOT, prog.pdf);
  if (!existsSync(path)) { console.log(`· ${e.data.id}: no está el PDF en ${prog.pdf} (no se comprueba la huella)`); continue; }
  const sha = createHash('sha256').update(readFileSync(path)).digest('hex');
  if (sha !== e.data.sha256) { problems++; console.log(`✘ ${e.data.id}: la huella del PDF no coincide con la ficha de evidencia`); }
  else console.log(`✔ ${e.data.id}: huella del PDF correcta`);
}

// 2. Cada cita, en su página (o entre su página y la final si ocupa dos).
let checked = 0;
let skipped = 0;
for (const c of d.commitments) {
  for (const s of c.data.declaraciones) {
    const prog = PROGRAMS[s.evidencia];
    if (!prog || !s.pagina) { skipped++; continue; }
    const last = (s as { pagina_fin?: number | null }).pagina_fin ?? s.pagina;
    const texts: string[] = [];
    for (let p = s.pagina; p <= last; p++) { const t = pageText(prog.party, p); if (t !== null) texts.push(t); }
    if (texts.length === 0) { skipped++; continue; }
    checked++;
    // Al unir dos páginas, se quita el número de página que el PDF imprime al principio de la siguiente («43 cada año…»).
    const joined = texts.map((t, i) => (i > 0 ? t.replace(/^\s*\d{1,3}\s+/, '') : t)).join(' ');
    if (!joined.includes(norm(cleanText(s.cita)))) {
      problems++;
      console.log(`✘ ${c.data.codigo} (${s.id}): la cita no aparece literalmente en la página ${s.pagina}${last !== s.pagina ? `–${last}` : ''}: «${s.cita.slice(0, 70)}…»`);
    }
  }
}
console.log(`\nCitas comprobadas: ${checked} · sin comprobar (otras fuentes o sin texto del programa): ${skipped} · problemas: ${problems}`);
if (problems) process.exitCode = 1;
