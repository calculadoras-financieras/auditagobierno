// Genera docs/fichas/indicadores.md a partir del catálogo (sin copiar a mano, para evitar errores).
// Uso: npm run fichas -w @ag/indicators
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOG, catalogSeriesCode } from '@ag/connectors';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const out = join(ROOT, 'docs', 'fichas', 'indicadores.md');

const lines: string[] = [
  '# Fichas metodológicas de indicadores',
  '',
  '> Documento generado automáticamente desde `packages/connectors/src/catalog.ts`. No editar a mano.',
  '> Cada ficha debe ser **aprobada por el propietario** antes de que el sistema capture y publique sus datos.',
  '',
  '| # | Indicador | Organismo | Periodicidad | Unidad |',
  '|---|---|---|---|---|',
  ...CATALOG.map((c, i) => `| ${i + 1} | ${c.name} | ${c.organism} | ${c.periodicity} | ${c.unit} |`),
  '',
];
CATALOG.forEach((c, i) => {
  lines.push(
    `## ${i + 1}. ${c.name}`,
    '',
    `- **Identificador:** \`${c.id}\``,
    `- **Organismo:** ${c.organism} · **Serie:** \`${catalogSeriesCode(c)}\``,
    `- **Periodicidad:** ${c.periodicity} · **Unidad:** ${c.unit} · **Cobertura:** ${c.territorialCoverage}`,
    `- **Histórico que se cargará:** desde ${c.historyFrom.slice(0, 7)}`,
    `- **Fuente oficial:** ${c.sourcePage}`,
    `- **Metodología oficial:** ${c.methodologyUrl}`,
    '',
    `**Qué mide.** ${c.definition}`,
    '',
    `**Cómo se elabora y limitaciones.** ${c.methodology}`,
    '',
    ...(c.comparesWith ? [`**Comparación con otro organismo** (\`${c.comparesWith.id}\`). ${c.comparesWith.note}`, ''] : []),
    `*Nota interna:* ${c.notes}`,
    '',
  );
});
lines.push(
  '## Avisos que acompañarán siempre a estos datos',
  '',
  '- La evolución de un indicador no demuestra por sí sola que el Gobierno sea responsable del resultado.',
  '- Cuando dos organismos miden lo mismo (paro EPA/Eurostat, IPC/IPCA) se muestran ambas cifras; ninguna se presenta como "la correcta".',
  '- Los datos provisionales o adelantados se marcan como tales y sus revisiones se conservan.',
  '',
);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, lines.join('\n'), 'utf8');
console.log(`Fichas escritas en ${out}`);
