// Prueba integral de la web (Fase 17): recorre todas las páginas públicas siguiendo los enlaces internos y comprueba
// que cargan, que llevan las cabeceras de seguridad y la CSP, que no hay enlaces rotos y que no aparecen restos de
// errores de programación («undefined», «NaN», «[object Object]»). También prueba que /admin no se abre sin acceso.
// Uso (con la web compilada en marcha):  npm run check-site -w @ag/web -- --url http://localhost:4322
// Panel (solo en el ordenador de desarrollo, que entra con el usuario de prueba):  … -- --url http://localhost:4321 --admin
//   Recorre todas las pantallas del panel SIN pulsar ningún botón y comprueba sus formularios.
import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const base = (args[args.indexOf('--url') + 1] ?? 'http://localhost:4322').replace(/\/$/, '');
const START = ['/', '/compromisos', '/partidos', '/temas', '/noticias', '/comparador', '/indicadores', '/metodologia', '/fuentes', '/correcciones', '/datos'];
const REQUIRED = ['x-frame-options', 'x-content-type-options', 'referrer-policy', 'permissions-policy', 'strict-transport-security'];
// Con --admin se usa el servidor de desarrollo, donde Astro no aplica su CSP de scripts (solo existe al compilar).
const withAdmin = args.includes('--admin');
// Los archivos de apps/web/public (iconos, logotipos) llevan sus cabeceras por public/_headers, que solo aplica Cloudflare
// (y la web compilada); el servidor de desarrollo no lo lee. Por eso, con --admin, a esos archivos no se les exigen.
const PUBLIC_FILES = new Set(readdirSync(new URL('../public/', import.meta.url), { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile() && !d.name.startsWith('_'))
  .map((d) => '/' + relative(fileURLToPath(new URL('../public/', import.meta.url)), join(d.parentPath, d.name)).replaceAll('\\', '/')));
const BAD_TEXT = /\b(undefined|NaN)\b|\[object Object\]/;

const problems: string[] = [];
const seen = new Set<string>();
const queue = [...START];
let pages = 0;
let files = 0;

async function visit(path: string): Promise<void> {
  const res = await fetch(base + path, { redirect: 'manual' });
  const type = res.headers.get('content-type') ?? '';
  if (res.status !== 200) { problems.push(`${path}: estado ${res.status}`); return; }
  const csp = res.headers.get('content-security-policy') ?? '';
  if (!(withAdmin && PUBLIC_FILES.has(path))) {
    for (const h of REQUIRED) if (!res.headers.get(h)) problems.push(`${path}: falta la cabecera ${h}`);
    if (!/frame-ancestors 'none'/.test(csp)) problems.push(`${path}: la CSP no prohíbe los marcos`);
  }
  if (!type.includes('text/html')) { files++; return; }
  pages++;
  if (!withAdmin && !/script-src 'self'/.test(csp)) problems.push(`${path}: falta la CSP de scripts`);
  const html = await res.text();
  const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
  if (BAD_TEXT.test(text)) problems.push(`${path}: aparece «${BAD_TEXT.exec(text)![0]}» en el texto`);
  if (/AuditaGobierno/.test(html)) problems.push(`${path}: aparece el nombre anterior de la web`);
  if (!/Iniciativa independiente y no gubernamental/.test(text)) problems.push(`${path}: falta el aviso de independencia`);
  for (const m of html.matchAll(/href="([^"#]*)(#[^"]*)?"/g)) {
    const href = m[1]!;
    if (!href.startsWith('/') || href.startsWith('//') || href.startsWith('/admin') || href.startsWith('/_astro/')) continue;
    const clean = href.replace(/&amp;/g, '&');
    if (!seen.has(clean)) queue.push(clean);
  }
}

// Ocho páginas a la vez: la web tiene más de mil direcciones contando las imágenes para compartir.
while (queue.length) {
  const batch: string[] = [];
  while (queue.length && batch.length < 8) {
    const p = queue.shift()!;
    if (!seen.has(p)) { seen.add(p); batch.push(p); }
  }
  await Promise.all(batch.map((p) => visit(p).catch((e) => problems.push(`${p}: ${(e as Error).message}`))));
}

const admin = await fetch(`${base}/admin`, { redirect: 'manual' });
let adminPages = 0;
let adminForms = 0;
if (!withAdmin) {
  // El panel nunca debe abrirse sin identificación (en la versión compilada no existe el atajo de desarrollo).
  if (admin.status === 200) problems.push('/admin: se abre sin identificación');
  // Sin acceso, las páginas y los botones del panel deben rechazar la petición (401/403/503), nunca fallar (500):
  // un fallo al cargar el código de una página (02-12-2026, /admin/accion) solo se ve así.
  for (const [path, init] of [
    ['/admin/accion', { method: 'POST' }],
    ['/admin/tareas', {}],
    ['/%61dmin', {}],
  ] as const) {
    const r = await fetch(`${base}${path}`, { redirect: 'manual', ...init });
    if (![401, 403, 503].includes(r.status)) problems.push(`${path} sin acceso: debería rechazarse (401/403/503) y responde ${r.status}`);
  }
  const missing = await fetch(`${base}/no-existe-esta-pagina`, { redirect: 'manual' });
  if (missing.status !== 404 || !(await missing.text()).includes('lang="es"')) problems.push('Página inexistente: debería mostrar la página 404 propia en español');
  const sec = await fetch(`${base}/.well-known/security.txt`);
  if (sec.status !== 200 || !(await sec.text()).includes('Contact:')) problems.push('/.well-known/security.txt: falta o no tiene contacto');
} else {
  // Recorrido del panel (solo lectura: nunca se envía ningún formulario).
  const aq = ['/admin'];
  const aseen = new Set<string>();
  while (aq.length && adminPages < 400) {
    const path = aq.shift()!;
    if (aseen.has(path)) continue;
    aseen.add(path);
    const res = await fetch(base + path, { redirect: 'manual' });
    if (res.status !== 200) { problems.push(`${path}: estado ${res.status}`); continue; }
    adminPages++;
    if (res.headers.get('cache-control') !== 'no-store') problems.push(`${path}: el panel debe ir con cache-control no-store`);
    if (!/noindex/.test(res.headers.get('x-robots-tag') ?? '')) problems.push(`${path}: falta x-robots-tag noindex`);
    const html = await res.text();
    const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
    if (BAD_TEXT.test(text)) problems.push(`${path}: aparece «${BAD_TEXT.exec(text)![0]}» en el texto`);
    for (const f of html.matchAll(/<form[^>]*action="\/admin\/accion"[^>]*>([\s\S]*?)<\/form>/g)) {
      adminForms++;
      const body = f[1]!;
      if (!/^<button type="submit" class="no-enter" disabled hidden/.test(body)) problems.push(`${path}: formulario sin bloqueo de la tecla Intro`);
      if (!/name="objetivo"/.test(body)) problems.push(`${path}: formulario sin objetivo`);
      if (!/name="accion"/.test(body)) problems.push(`${path}: formulario sin acción`);
    }
    for (const m of html.matchAll(/href="(\/admin[^"#]*)"/g)) {
      const clean = m[1]!.replace(/&amp;/g, '&');
      // Las variantes de paginación y filtros de candidatos se limitan para no recorrer cientos de combinaciones.
      if (/pagina=([2-9]|\d\d)/.test(clean)) continue;
      if (!aseen.has(clean)) aq.push(clean);
    }
  }
  const getOnly = await fetch(`${base}/admin/accion`, { redirect: 'manual' });
  if (getOnly.status !== 405) problems.push(`/admin/accion: por GET debería responder 405 y responde ${getOnly.status}`);
  const foreign = await fetch(`${base}/admin/accion`, { method: 'POST', redirect: 'manual', headers: { origin: 'https://otra-web.invalid', 'content-type': 'application/x-www-form-urlencoded' }, body: 'accion=aceptar_candidato&objetivo=cand-pp-0000000000000000' });
  if (foreign.status !== 403) problems.push(`/admin/accion: un formulario de otra web debería rechazarse (403) y responde ${foreign.status}`);
}

console.log(withAdmin
  ? `Recorridas ${pages} páginas y ${files} descargas en ${base}; panel: ${adminPages} pantallas y ${adminForms} formularios (sin enviar ninguno).`
  : `Recorridas ${pages} páginas y ${files} descargas en ${base}; /admin sin acceso → ${admin.status}.`);
if (problems.length) {
  console.log(`✘ ${problems.length} problema(s):`);
  for (const p of problems) console.log(`  - ${p}`);
  process.exitCode = 1;
} else {
  console.log('✔ Sin problemas: todas las páginas cargan, con cabeceras de seguridad, CSP, aviso de independencia y sin enlaces rotos.');
}
