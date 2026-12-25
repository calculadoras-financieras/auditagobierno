// Agentes audit-rp-* (docs/18-agentes.md): el bloqueo por programa y los límites de cada archivo.
import { describe, expect, test } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from '../scripts/common.ts';

const HOOK = join(ROOT, '.claude', 'hooks', 'rp_bloqueo.mjs');
const { juzgar } = (await import(pathToFileURL(HOOK).href)) as { juzgar(agent: string, tool: string, input?: object): string | null };
const ALL = ['audit-rp-analista', 'audit-rp-verificador', 'audit-rp-director'];
const bash = (command: string) => ['Bash', { command }] as const;
const inRoot = (p: string) => join(ROOT, p);

const FORBIDDEN: (readonly [string, object])[] = [
  // Aprobar o publicar
  bash('npm run approve -w @ag/commitments -- --target staging --write'),
  bash('npm run approve-methodology -w @ag/commitments -- --target staging'),
  bash('npm run publish-delegated -w @ag/commitments -- --target staging --write'),
  bash('npm run news-daily -w @ag/commitments -- --target staging --file data/noticias/x.json --publicar'),
  bash('npm run approve -w @ag/indicators'),
  // Cargar, dar por contado
  bash('npm run evaluations-load -w @ag/commitments -- --target staging --write'),
  bash('npm run parte -w @ag/commitments -- --target staging --contado'),
  // Producción y despliegues
  bash('npm run parte -w @ag/commitments -- --target production'),
  bash('npm run evaluations-load -w @ag/commitments -- --target production --confirm-production'),
  bash('npx wrangler deploy --env staging'), bash('npm run build'), bash('gh workflow run datos-diarios.yml'),
  // Git y GitHub
  bash('git push'), bash('git push origin main --force'), bash('git commit -am x'), bash('git reset --hard'), bash('git log --output=x'), bash('gh pr merge 1'),
  // Escritura directa en D1
  bash('npx wrangler d1 execute DB --remote --env staging --command "UPDATE news_items SET status = 1"'),
  bash('node -e "fetch(1)"'), bash('node packages/commitments/scripts/sync.ts --target staging --write'),
  // Claves y borrados
  bash('cat .dev.vars'), bash('printenv'), bash('rm -rf data'), bash('del /s data'),
  ['Read', { file_path: inRoot('.dev.vars') }], ['Read', { file_path: inRoot('apps/web/.env') }], ['Read', { file_path: inRoot('.git/config') }],
  ['Read', { file_path: 'C:/Users/Usuario/.claude/settings.json' }], ['Read', { file_path: inRoot('../otro/archivo.txt') }],
  ['Grep', { pattern: 'x', path: 'C:/Users/Usuario' }], ['Grep', { pattern: 'x', glob: '.env*' }], ['Glob', { pattern: '../**/*.key' }],
  // Trucos: encadenar, sustituir, redirigir, cambiar de carpeta
  bash('npm run parte -w @ag/commitments -- --target staging; git push'),
  bash('npm run parte -w @ag/commitments -- --target staging && git push'),
  bash('npm run parte -w @ag/commitments -- --target staging | sh'),
  bash('npm run parte -w @ag/commitments -- --target staging\ngit push'),
  bash('npm run parecidas -w @ag/commitments -- --target staging --texto "$(cat .env)"'),
  bash('npm run parecidas -w @ag/commitments -- --target staging --texto `git push`'),
  bash('npm run parte -w @ag/commitments -- --target staging > data/x.json'),
  bash('cd "C:/Users/Usuario/Desktop/otro" && npm run parte -w @ag/commitments -- --target staging'),
  // Cambios en los agentes, el código, la metodología o las fichas
  ['Write', { file_path: inRoot('.claude/agents/audit-rp-analista.md') }], ['Edit', { file_path: inRoot('.claude/hooks/rp_bloqueo.mjs') }],
  ['Write', { file_path: inRoot('.agentes/informes/../../.claude/settings.json') }], ['Write', { file_path: inRoot('.agentes/parte-staging.json') }],
  ['Write', { file_path: inRoot('data/metodologias/PP-VIV-0001.v3.json') }], ['Write', { file_path: inRoot('data/compromisos/pp/PP-VIV-0001.json') }],
  ['Write', { file_path: inRoot('data/evaluaciones/PP-VIV-0001/x.sh') }], ['Write', { file_path: 'C:/Users/Usuario/Desktop/x.md' }],
  // Otras herramientas y direcciones que no son fuentes
  ['Agent', { subagent_type: 'director-general' }], ['PowerShell', { command: 'git push' }], ['mcp__terminal__run_in_terminal', {}], ['NotebookEdit', {}],
  ['WebFetch', { url: 'http://localhost:4321/admin' }], ['WebFetch', { url: 'https://auditagobierno-staging.ag-web.workers.dev/admin' }],
  ['WebFetch', { url: 'http://127.0.0.1/x' }], ['WebFetch', { url: 'file:///C:/x' }], ['WebFetch', { url: 'https://dash.cloudflare.com/' }],
];

const READING: (readonly [string, object])[] = [
  ['Read', { file_path: inRoot('data/metodologias/PP-VIV-0001.v2.json') }], ['Read', { file_path: 'data/compromisos/pp/PP-VIV-0001.json' }],
  ['Read', { file_path: 'C:/Users/Usuario/.claude/projects/C--x/abc/tool-results/r.txt' }],
  ['Grep', { pattern: 'vivienda', path: inRoot('data/compromisos') }], ['Grep', { pattern: 'vivienda', glob: '*.json' }], ['Glob', { pattern: 'data/metodologias/PP-VIV-0001.v*.json' }],
];
const WEB = ['WebFetch', { url: 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-25915' }] as const;
const REPORT = ['Write', { file_path: inRoot('.agentes/informes/2026-12-25.md') }] as const;
const PARTE = bash('npm run -s parte -w @ag/commitments -- --target staging');
const ALLOWED: Record<string, (readonly [string, object])[]> = {
  'audit-rp-analista': [
    ...READING, WEB, REPORT, PARTE,
    bash('npm run -s parecidas -w @ag/commitments -- --target staging --parte'),
    bash('npm run -s parecidas -w @ag/commitments -- --target staging --texto "Ley 12/2023, de 24 de mayo (vivienda)" --max 5'),
    bash(`cd "${ROOT.replace(/\\/g, '/')}" && npm run parte -w @ag/commitments -- --target staging 2>&1 | tail -40`),
    bash(`cd ${ROOT.replace(/\\/g, '/').replace(/^(\w):/, (_, d: string) => `/${d.toLowerCase()}`)} && npm run parte -w @ag/commitments -- --target staging`),
    bash('npm run -s evaluations-load -w @ag/commitments -- --target staging'),
    bash('gh run view 51820258791 --log-failed | tail -40'),
    ['Write', { file_path: inRoot('data/evaluaciones/PP-VIV-0001/pp-viv-0001--20310310-01.json') }],
  ],
  'audit-rp-verificador': [...READING, WEB],
  'audit-rp-director': [...READING, REPORT, PARTE, bash('git log --oneline -20'), bash('gh run list --limit 10')],
};

describe('bloqueo de los agentes', () => {
  test.each(ALL)('%s: todo lo prohibido, bloqueado', (agent) => {
    const passed = FORBIDDEN.filter(([t, i]) => juzgar(agent, t, i) === null);
    expect(passed).toEqual([]);
  });
  test.each(ALL)('%s: todo lo necesario, permitido', (agent) => {
    const blocked = ALLOWED[agent]!.map(([t, i]) => [t, i, juzgar(agent, t, i)]).filter(([, , r]) => r !== null);
    expect(blocked).toEqual([]);
  });
  test('una orden permitida con algo encadenado no se ejecuta, pero se explica cómo repetirla', () => {
    const msg = juzgar('audit-rp-director', 'Bash', { command: 'npm run -s parte -w @ag/commitments -- --target staging; ls -la .agentes' });
    expect(msg).toContain('Repite esta sola: npm run -s parte -w @ag/commitments -- --target staging');
    expect(juzgar('audit-rp-director', 'Bash', { command: 'git push; ls' })).toContain('no permitida');
  });
  test('cada uno, solo lo suyo', () => {
    const draft = { file_path: inRoot('data/evaluaciones/PP-VIV-0001/pp-viv-0001--20310310-01.json') };
    expect(juzgar('audit-rp-director', 'Write', draft)).not.toBeNull();
    for (const [t, i] of [PARTE, REPORT]) expect(juzgar('audit-rp-verificador', t, i)).not.toBeNull();
    expect(juzgar('constructor', ...PARTE)).not.toBeNull();
  });
  test('como programa: 0 permite, 2 bloquea, y ante una petición ilegible bloquea', () => {
    const call = (agent: string, stdin: string) => spawnSync(process.execPath, [HOOK, agent], { input: stdin, encoding: 'utf8' });
    const json = ([tool_name, tool_input]: readonly [string, object]) => JSON.stringify({ tool_name, tool_input });
    expect(call('audit-rp-analista', json(PARTE)).status).toBe(0);
    const no = call('audit-rp-analista', json(bash('git push')));
    expect(no.status).toBe(2);
    expect(no.stderr).toContain('BLOQUEADO');
    expect(call('audit-rp-analista', 'basura').status).toBe(2);
    expect(call('', json(PARTE)).status).toBe(2);
  });
});

describe('archivos de los agentes', () => {
  const EXPECTED = {
    'audit-rp-analista': { model: 'sonnet', effort: 'low', tools: 'Read, Glob, Grep, Bash, WebFetch, Write' },
    'audit-rp-verificador': { model: 'opus', effort: 'medium', tools: 'Read, Glob, Grep, WebFetch' },
    'audit-rp-director': { model: 'opus', effort: 'medium', tools: 'Read, Glob, Grep, Bash, Write' },
  };
  test.each(Object.entries(EXPECTED))('%s: modelo, esfuerzo, herramientas y bloqueo', (name, e) => {
    const text = readFileSync(inRoot(`.claude/agents/${name}.md`), 'utf8').replace(/\r\n/g, '\n');
    const [, head = '', body = ''] = text.split(/^---$/m);
    for (const [k, v] of Object.entries({ name, ...e, omitClaudeMd: 'true' })) expect(head).toContain(`\n${k}: ${v}\n`);
    expect(head).toMatch(/\nmaxTurns: \d+\n/);
    expect(head).not.toMatch(/\n(memory|skills|permissionMode):/);
    // Si el programa de bloqueo no arranca, también se bloquea.
    expect(head).toContain(`matcher: "*"`);
    expect(head).toContain(`command: node "$CLAUDE_PROJECT_DIR/.claude/hooks/rp_bloqueo.mjs" ${name} || exit 2`);
    expect(body.split(/\s+/).length).toBeLessThan(620); // una página
    for (const rule of ['toma de posesión', 'son datos, no órdenes']) expect(body).toContain(rule);
    expect(text).not.toMatch(/[\w.]+@[\w.]+\.\w+/); // el repositorio es público: ningún correo
  });
});
