// Informe público del estado de los datos (docs/estado-datos.md). Lo genera la automatización mensual
// y se guarda en el repositorio: deja constancia pública de qué se ha actualizado, qué ha fallado y qué está pendiente.
// Uso: npm run report -w @ag/commitments -- --target staging
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { dbFrom, parseArgs, ROOT } from './common.ts';

const args = parseArgs(process.argv.slice(2));
const db = dbFrom(args);
const target = args.get('target') ?? 'local';

const indicators = await db.query<{ id: string; name: string; periodicity: string; last_period: string | null; last_capture: string | null; last_run: string | null; last_status: string | null }>(`
  SELECT i.id, i.name, i.periodicity,
         (SELECT MAX(period) FROM v_observations_current o WHERE o.indicator_id = i.id) AS last_period,
         (SELECT MAX(captured_at) FROM observations o WHERE o.indicator_id = i.id) AS last_capture,
         (SELECT MAX(started_at) FROM fetch_runs f WHERE f.job = 'indicator:' || i.id) AS last_run,
         (SELECT status FROM fetch_runs f WHERE f.job = 'indicator:' || i.id ORDER BY started_at DESC LIMIT 1) AS last_status
    FROM v_public_indicators i ORDER BY i.name`);
const [counts] = await db.query<Record<string, number>>(`
  SELECT (SELECT COUNT(*) FROM v_public_commitments) AS compromisos,
         (SELECT COUNT(*) FROM v_public_methodologies) AS metodologias,
         (SELECT COUNT(*) FROM v_public_evaluations) AS evaluaciones,
         (SELECT COUNT(*) FROM boe_alerts WHERE status = 'pendiente') AS alertas,
         (SELECT COUNT(*) FROM evidences WHERE link_status = 'no_disponible') AS enlaces_caidos,
         (SELECT COUNT(*) FROM evidences) AS evidencias`);
const errors = await db.query<{ job: string; started_at: string; error: string | null }>(`
  SELECT job, started_at, error FROM fetch_runs
   WHERE status = 'error' AND started_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-31 days') ORDER BY started_at DESC LIMIT 20`);
const jobs = await db.query<{ job: string; last: string; status: string }>(`
  SELECT f.job, f.started_at AS last, f.status FROM fetch_runs f
   WHERE f.job NOT LIKE 'indicator:%' AND f.started_at = (SELECT MAX(started_at) FROM fetch_runs g WHERE g.job = f.job) ORDER BY f.job`);
const day = (s: string | null) => (s ? s.slice(0, 10) : '—');

const md = [
  '# Estado de los datos',
  '',
  `> Informe generado automáticamente el ${new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })} (hora peninsular) desde la base de datos «${target}». No editar a mano.`,
  '',
  '## Resumen',
  '',
  `- Compromisos publicados: ${counts?.compromisos ?? 0} · metodologías aprobadas: ${counts?.metodologias ?? 0} · evaluaciones publicadas: ${counts?.evaluaciones ?? 0}`,
  `- Evidencias: ${counts?.evidencias ?? 0} (enlaces no disponibles: ${counts?.enlaces_caidos ?? 0})`,
  `- Alertas del BOE pendientes de revisión humana: ${counts?.alertas ?? 0}`,
  '',
  '## Indicadores oficiales',
  '',
  '| Indicador | Periodicidad | Último periodo | Última captura | Última consulta | Resultado |',
  '|---|---|---|---|---|---|',
  ...indicators.map((i) => `| ${i.name} | ${i.periodicity} | ${i.last_period ?? '—'} | ${day(i.last_capture)} | ${day(i.last_run)} | ${i.last_status ?? '—'} |`),
  '',
  '## Otras tareas automáticas',
  '',
  '| Tarea | Última ejecución | Resultado |',
  '|---|---|---|',
  ...(jobs.length ? jobs.map((j) => `| ${j.job} | ${day(j.last)} | ${j.status} |`) : ['| — | — | — |']),
  '',
  '## Errores de los últimos 31 días',
  '',
  ...(errors.length ? errors.map((e) => `- ${day(e.started_at)} · ${e.job}: ${(e.error ?? '').slice(0, 200)}`) : ['Ninguno.']),
  '',
];
const out = join(ROOT, 'docs', 'estado-datos.md');
writeFileSync(out, md.join('\n'), 'utf8');
console.log(`Escrito ${out}`);
