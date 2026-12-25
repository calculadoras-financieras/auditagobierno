// BLOQUEO DE LOS AGENTES DE REVISANDO PROMESAS (docs/18-agentes.md). Claude Code lo llama antes de cada herramienta de los
// agentes audit-rp-* (campo «hooks» de .claude/agents/audit-rp-*.md). Salida 2 = bloqueado, con el motivo.
// Funciona por lista de PERMITIDOS: lo que no está aquí, no se puede. Pruebas: packages/commitments/test/agentes.test.ts
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const norm = (p) => p.replace(/\\/g, '/').toLowerCase();
const VALUE = String.raw`(?:"[^"]*"|'[^']*'|[\w./:-]+)`;
const npm = (script, args) => new RegExp(String.raw`^npm run (?:-s |--silent )?${script} -w @ag/commitments --(?: ${args})+$`);
const PARTE = npm('parte', '--target (?:staging|local)');
const PARECIDAS = npm('parecidas', `(?:--target (?:staging|local)|--parte|--max \\d+|--texto ${VALUE})`);
// Sin --write: solo comprueba el borrador. La carga la hace la sesión principal, después del verificador.
const COMPROBAR = npm('evaluations-load', '--target (?:staging|local)');

const INFORME = /^\.agentes\/informes\/[\w-]+\.md$/;
const BORRADOR = /^data\/evaluaciones\/(?:pp|vox|ppvox|coal|gob)-[a-z]{3}-\d{4}\/[a-z0-9-]+\.json$/;
export const AGENTES = {
  'audit-rp-analista': { comandos: [PARTE, PARECIDAS, COMPROBAR, /^gh run view \d+ --log-failed$/], escribe: [INFORME, BORRADOR] },
  'audit-rp-verificador': { comandos: [], escribe: [] },
  'audit-rp-director': { comandos: [PARTE, /^git log(?: --oneline)?(?: -n? ?\d{1,2})?$/, /^gh run list(?: --limit \d{1,2})?$/], escribe: [INFORME] },
};

const CLAVES = /(?:^|\/)(?:\.env[^/]*|\.dev\.vars[^/]*|[^/]*\.(?:pem|key|pfx)|[^/]*(?:credential|token|client_secret)[^/]*\.(?:json|txt|toml)|secrets|\.wrangler|\.ssh|\.git)(?:\/|$)/;
const FIN = 'No busques otro camino: termina y dilo en tu respuesta.';

function dentro(p) {
  // Fuera de Windows (pruebas en GitHub), «C:/…» parecería una carpeta de este proyecto.
  if (process.platform !== 'win32' && /^[a-z]:/i.test(String(p))) return null;
  const abs = norm(resolve(ROOT, String(p)));
  const root = norm(ROOT);
  if (abs === root) return '';
  return abs.startsWith(`${root}/`) ? abs.slice(root.length + 1) : null;
}
function leer(p) {
  if (!p) return null;
  const abs = norm(resolve(ROOT, String(p)));
  if (CLAVES.test(abs)) return `Las claves y los archivos internos no se leen. ${FIN}`;
  // Resultados largos que la propia aplicación guarda aparte.
  if (dentro(p) === null && !/\/\.claude\/projects\/[^/]+\/.*tool-results\//.test(abs)) return `Solo se leen archivos de este proyecto. ${FIN}`;
  return null;
}

/** null = permitido; un texto = bloqueado, con el motivo. */
export function juzgar(agente, tool, input = {}) {
  const a = Object.hasOwn(AGENTES, agente) ? AGENTES[agente] : null;
  if (!a) return `Agente desconocido: ${agente}.`;
  if (tool === 'Bash') {
    // Se admite «cd <esta carpeta> &&» delante y «| head» o «| tail» detrás; ningún otro encadenado, variable ni redirección.
    let c = String(input.command ?? '').trim();
    const cd = /^cd ("[^"]+"|'[^']+'|\S+) && (.+)$/s.exec(c);
    if (cd && dentro(cd[1].replace(/^["']|["']$/g, '').replace(/^\/([a-z])\//i, '$1:/')) === '') c = cd[2].trim();
    c = c.replace(/ 2>&1(?= \||$)/, '').replace(/ \| (?:head|tail) (?:-n ?)?-?\d+$/, '').trim();
    const permitida = (x) => !/[;&|<>`$\r\n\\]/.test(x) && a.comandos.some((re) => re.test(x));
    if (!permitida(c)) {
      const primera = c.split(/\s*(?:;|&&|\|\||\r?\n)\s*/)[0];
      if (primera !== c && permitida(primera)) return `No se ha ejecutado nada: las órdenes van de una en una. Repite esta sola: ${primera}`;
      return `Orden no permitida para ${agente}. No puede aprobar, publicar, cargar, desplegar, subir a GitHub, escribir en la base de datos, borrar ni tocar producción. ${FIN}`;
    }
    return null;
  }
  if (tool === 'Write' || tool === 'Edit') {
    const rel = dentro(input.file_path ?? '');
    if (rel && a.escribe.some((re) => re.test(rel))) return null;
    return `${agente} no puede escribir ahí${a.escribe.length ? ' (solo informes en .agentes/informes/' + (a.escribe.includes(BORRADOR) ? ' y borradores en data/evaluaciones/<CÓDIGO>/' : '') + ')' : ': solo lee'}. ${FIN}`;
  }
  if (tool === 'Read') return leer(input.file_path ?? '');
  if (tool === 'Grep' || tool === 'Glob') {
    const g = norm(String(tool === 'Glob' ? input.pattern ?? '' : input.glob ?? ''));
    if (/\.\.\/|^\/|^[a-z]:|^~/.test(g) || CLAVES.test(g)) return `Solo se busca en archivos de este proyecto. ${FIN}`;
    return leer(input.path);
  }
  if (tool === 'WebFetch') {
    let u;
    try { u = new URL(String(input.url)); } catch { return 'Dirección web no válida.'; }
    if (!/^https?:$/.test(u.protocol) || u.username || u.port || !u.hostname.includes('.') || /^[\d.]+$|workers\.dev$|(?:^|\.)(?:cloudflare|github)\.com$/.test(u.hostname)) return `Solo páginas públicas de las fuentes. ${FIN}`;
    return null;
  }
  return `Herramienta no permitida para ${agente}: ${tool}. ${FIN}`;
}

if (process.argv[1] && norm(resolve(process.argv[1])) === norm(fileURLToPath(import.meta.url))) {
  let buf = '';
  process.stdin.on('data', (d) => { buf += d; }).on('end', () => {
    let r;
    try {
      const j = JSON.parse(buf);
      r = juzgar(process.argv[2], j.tool_name, j.tool_input);
    } catch { r = 'no se ha podido leer la petición.'; }
    if (r) { process.stderr.write(`BLOQUEADO: ${r}`); process.exit(2); }
    process.exit(0);
  });
}
