// Lista de comprobación para abrir la web al público (Fase 18). SOLO LEE: no despliega, no migra y no cambia nada.
// Dice qué está listo, qué falta y quién debe hacerlo. Uso: npm run preflight-production -w @ag/web
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..');
type Who = 'propietario' | 'Claude' | 'ambos';
const rows: { ok: boolean; what: string; who: Who; detail: string }[] = [];
const check = (ok: boolean, what: string, who: Who, detail: string) => rows.push({ ok, what, who, detail });

// 1. Datos del titular y revisión legal (M-022).
const legal = readFileSync(join(WEB, 'src', 'lib', 'legal.ts'), 'utf8');
check(!/name:\s*''/.test(legal), 'Nombre del titular en los textos legales', 'propietario', 'Facilitar a Claude el nombre y apellidos del titular (M-010/M-022).');
check(!/email:\s*''/.test(legal), 'Correo de contacto público', 'propietario', 'Facilitar a Claude un correo de contacto para la web.');
check(/LEGAL_DRAFT\s*=\s*false/.test(legal), 'Revisión legal de aviso legal y privacidad', 'propietario', 'Sin abogado (decisión del propietario, 03-12-2026): Claude hace una revisión conservadora (docs/08-legal.md § 6), el propietario la lee y la aprueba, y entonces Claude quita la marca de borrador.');
check(existsSync(join(WEB, '..', '..', 'LICENSE')), 'Licencia del código (MIT)', 'Claude', 'Añadir el archivo LICENSE en la raíz del repositorio.');

// 2. Configuración de producción (wrangler.jsonc, sin comentarios).
const jsonc = readFileSync(join(WEB, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/,\s*([}\]])/g, '$1');
const cfg = JSON.parse(jsonc) as { env: Record<string, { vars?: Record<string, string>; routes?: unknown[] }> };
const prod = cfg.env['production'] ?? {};
const v = prod.vars ?? {};
check(Array.isArray(prod.routes) && prod.routes.length > 0, 'Dominio propio conectado a la web', 'ambos', 'El propietario elige y compra el dominio (gasto, requiere su autorización); Claude configura la ruta.');
check(v['SITE_STAGE'] === 'production', 'Marca de entorno «production»', 'Claude', 'Añadir SITE_STAGE=production a la configuración de producción (quita «Versión de desarrollo» y permite indexar).');
check(!!v['CF_ACCESS_TEAM_DOMAIN'] && !!v['CF_ACCESS_AUD'], 'Panel protegido con Cloudflare Access en producción', 'ambos', 'Crear en Access la aplicación del panel (/admin) del dominio propio (guía 03) y copiar sus datos públicos.');
check(!!v['TURNSTILE_SITE_KEY'], 'Protección antispam del buzón en producción', 'ambos', 'Añadir el dominio propio a Turnstile y guardar la clave secreta en el Worker de producción (guía 05).');
const astro = readFileSync(join(WEB, 'astro.config.mjs'), 'utf8');
check(!/revisandopromesas\.example/.test(astro), 'Dirección pública de la web en la configuración', 'Claude', 'Sustituir el dominio provisional de astro.config.mjs por el definitivo.');

// 3. Base de datos de producción: migraciones pendientes (consulta de solo lectura).
const req = createRequire(join(WEB, 'package.json'));
const pkgPath = req.resolve('wrangler/package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as { bin: string | Record<string, string> };
const bin = join(dirname(pkgPath), typeof pkg.bin === 'string' ? pkg.bin : pkg.bin['wrangler']!);
const res = spawnSync(process.execPath, [bin, 'd1', 'migrations', 'list', 'DB', '--env', 'production', '--remote'], { cwd: WEB, encoding: 'utf8', env: { ...process.env, CI: 'true', WRANGLER_SEND_METRICS: 'false' } });
const out = `${res.stdout ?? ''}${res.stderr ?? ''}`;
const pending = [...out.matchAll(/(\d{4}_[a-z0-9_]+\.sql)/g)].map((m) => m[1]);
if (res.status !== 0 && pending.length === 0) check(false, 'Base de datos de producción al día', 'Claude', `No se pudo consultar: ${out.trim().slice(-160)}`);
else check(pending.length === 0, 'Base de datos de producción al día', 'Claude', pending.length ? `Faltan ${pending.length} migraciones (${pending[0]} … ${pending.at(-1)}); se aplican con autorización.` : 'Todas las migraciones aplicadas.');

// Fichas pendientes de revisión (M-032: el propietario las revisa todas antes de abrir). Consulta de solo lectura a la base
// de PRUEBAS, que es donde se revisan; las de producción se copiarán ya revisadas.
const rev = spawnSync(process.execPath, [bin, 'd1', 'execute', 'DB', '--env', 'staging', '--remote', '--json', '--command', 'SELECT COUNT(*) AS n FROM v_pending_review'], { cwd: WEB, encoding: 'utf8', env: { ...process.env, CI: 'true', WRANGLER_SEND_METRICS: 'false' } });
const revN = rev.status === 0 ? (JSON.parse(rev.stdout) as { results: { n: number }[] }[])[0]?.results[0]?.n : undefined;
if (revN === undefined) check(false, 'Fichas revisadas por el propietario (M-032)', 'propietario', `No se pudo consultar la base de pruebas: ${`${rev.stderr ?? ''}`.trim().slice(-160)}`);
else check(revN === 0, 'Fichas revisadas por el propietario (M-032)', 'propietario', `Quedan ${revN} fichas «pendientes de revisión» (panel › Compromisos). Decidió revisarlas todas antes de abrir.`);

// 4. Contenido: se copiará desde las fuentes con las aprobaciones del propietario (no hay datos en producción).
check(false, 'Contenido cargado en producción (promesas, metodologías, estadísticas, hitos)', 'ambos', 'Claude carga los datos; el propietario autoriza la publicación (las aprobaciones se registran de nuevo a su nombre).');

const ok = rows.filter((r) => r.ok).length;
console.log(`\nPreparación para abrir la web al público: ${ok} de ${rows.length} puntos listos\n`);
for (const r of rows) console.log(`${r.ok ? '✔' : '✘'} ${r.what}${r.ok ? '' : `  [${r.who}] ${r.detail}`}`);
console.log('\nEste programa solo comprueba: no despliega, no migra y no cambia nada.');
