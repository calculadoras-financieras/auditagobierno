// Genera docs/revision/compromisos.md a partir de data/ (sin copiar a mano), para que el propietario revise cada ficha.
// Uso: npm run review-md -w @ag/commitments
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { loadData } from '../src/load.ts';
import { ROOT } from './common.ts';

const d = loadData(ROOT);
if (d.errors.length) throw new Error(`Fichas no válidas:\n${d.errors.join('\n')}`);
const ev = new Map(d.evidences.map((e) => [e.data.id, e.data]));
const out = join(ROOT, 'docs', 'revision', 'compromisos.md');

const lines: string[] = [
  '# Compromisos para revisión',
  '',
  '> Documento generado desde `data/compromisos` (no editar a mano). Cada cita se ha comprobado automáticamente, palabra por palabra,',
  '> contra el texto del PDF oficial en la página indicada. Pulse «abrir en la página» para comprobarla usted mismo.',
  '',
  '## Evidencias',
  '',
  ...d.evidences.map((e) => `- **${e.data.titulo}** (${e.data.autor}). ${e.data.url} · huella SHA-256 \`${e.data.sha256}\` · copia archivada: ${e.data.copia_archivada ?? '—'}`),
  '',
  '## Resumen',
  '',
  '| Código | Compromiso | Tipo | Página(s) |',
  '|---|---|---|---|',
  ...d.commitments.map(({ data: c }) => `| ${c.codigo} | ${c.texto_normalizado} | ${c.tipo} | ${c.declaraciones.map((s) => `${s.partido.toUpperCase()} p.${s.pagina}`).join(', ')} |`),
  '',
];
for (const { data: c } of d.commitments) {
  lines.push(`## ${c.codigo} · ${c.texto_normalizado}`, '');
  lines.push(`- **Origen:** ${c.origen} · **Partidos:** ${c.partidos.map((p) => p.toUpperCase()).join(', ')} · **Área:** ${c.categoria} · **Tipo:** ${c.tipo}`);
  lines.push(`- **Objetivo:** ${c.objetivo ?? '—'} · **Plazo:** ${c.plazo_texto ?? 'sin plazo (se evalúa al final de la legislatura)'} · **Administración competente:** ${c.administracion_competente}`);
  if (c.indicadores.length) lines.push(`- **Indicadores:** ${c.indicadores.map((i) => `${i.id} (${i.relacion})${i.nota ? ` — ${i.nota}` : ''}`).join('; ')}`);
  for (const s of c.declaraciones) {
    const e = ev.get(s.evidencia)!;
    lines.push('', `> «${s.cita}»`, '', `— ${s.partido.toUpperCase()} · ${s.tipo} · ${e.titulo}, página ${s.pagina} · [abrir en la página](${e.url}#page=${s.pagina})`);
  }
  if (c.notas_revision) lines.push('', `*Notas para la revisión:* ${c.notas_revision}`);
  lines.push('');
}
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, lines.join('\n'), 'utf8');
console.log(`Escrito ${out}`);
