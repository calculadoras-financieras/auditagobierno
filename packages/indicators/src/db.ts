// Acceso a la base de datos desde scripts de Node, mediante Wrangler (usa la sesión de Cloudflare
// del ordenador, o CLOUDFLARE_API_TOKEN en GitHub Actions). La configuración es apps/web/wrangler.jsonc.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface Db {
  /** Consulta de lectura. */
  query<T = Record<string, unknown>>(sql: string): Promise<T[]>;
  /** Ejecuta varias sentencias de escritura. */
  exec(statements: string[]): Promise<void>;
  readonly label: string;
}

export type Target = 'local' | 'staging' | 'production';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const WEB_DIR = join(ROOT, 'apps', 'web');

/** Ruta del ejecutable de la versión de Wrangler fijada en apps/web (sin depender de npx ni de la consola). */
function wranglerBin(): string {
  const require = createRequire(join(WEB_DIR, 'package.json'));
  const pkgPath = require.resolve('wrangler/package.json');
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as { bin?: string | Record<string, string> };
  const bin = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin?.['wrangler'];
  if (!bin) throw new Error('No se encuentra el ejecutable de Wrangler');
  return join(dirname(pkgPath), bin);
}

export class WranglerDb implements Db {
  readonly label: string;
  private readonly target: Target;

  constructor(target: Target) {
    this.target = target;
    this.label = target === 'local' ? 'D1 local' : `D1 remota (${target})`;
  }

  private run(extra: string[]): unknown {
    const targetArgs = this.target === 'local' ? ['--local'] : ['--remote', '--env', this.target];
    const res = spawnSync(process.execPath, [wranglerBin(), 'd1', 'execute', 'DB', ...targetArgs, '--json', ...extra], {
      cwd: WEB_DIR,
      encoding: 'utf8',
      env: { ...process.env, CI: 'true', WRANGLER_SEND_METRICS: 'false' },
      maxBuffer: 64 * 1024 * 1024,
    });
    const out = res.stdout ?? '';
    const start = out.indexOf('[');
    if (res.status !== 0 || start === -1) {
      const msg = (out + '\n' + (res.stderr ?? '')).match(/"text":\s*"([^"]+)"/)?.[1] ?? (res.stderr || out).trim().slice(-600);
      throw new Error(`Error de base de datos (${this.label}): ${msg}`);
    }
    return JSON.parse(out.slice(start));
  }

  async query<T>(sql: string): Promise<T[]> {
    const json = this.run(['--command', sql]) as Array<{ results?: T[] }>;
    return json[0]?.results ?? [];
  }

  /** Varias consultas de lectura en una sola llamada (cada llamada a Wrangler tarda unos segundos), en el mismo orden. */
  async queryAll(sqls: string[]): Promise<unknown[][]> {
    for (const s of sqls) if (!/^\s*SELECT\b/i.test(s) || s.includes(';')) throw new Error('queryAll solo admite consultas SELECT sueltas');
    const json = this.run(['--command', `${sqls.join(';\n')};`]) as Array<{ results?: unknown[]; success?: boolean }>;
    if (json.length !== sqls.length || json.some((r) => r.success === false || !Array.isArray(r.results))) throw new Error(`Respuesta incompleta de ${this.label}`);
    return json.map((r) => r.results!);
  }

  async exec(statements: string[]): Promise<void> {
    if (statements.length === 0) return;
    const dir = mkdtempSync(join(tmpdir(), 'ag-sql-'));
    try {
      const file = join(dir, 'batch.sql');
      writeFileSync(file, statements.join('\n') + '\n', 'utf8');
      this.run(['--file', file]);
    } catch (e) {
      // En remoto, «--file» sube el lote a un almacén de Cloudflare distinto de la API. Si esa subida falla por la red
      // («fetch failed»), se envían las mismas sentencias por la API normal (--command), en trozos y en el mismo orden.
      // Los programas que usan exec son idempotentes: repetirlos tras un fallo parcial no duplica nada.
      if (this.target === 'local' || !/fetch failed|could not be uploaded/i.test((e as Error).message)) throw e;
      console.warn(`${this.label}: la subida del lote falló (${(e as Error).message.slice(-80)}); se envía por la API en trozos.`);
      for (const chunk of chunkStatements(statements, COMMAND_CHUNK_CHARS)) this.run(['--command', chunk]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
}

/** Tamaño máximo de cada trozo enviado por --command (la línea de órdenes de Windows admite unos 32.000 caracteres). */
export const COMMAND_CHUNK_CHARS = 20_000;

/** Agrupa sentencias completas (terminadas en «;») en trozos de como mucho `max` caracteres, sin partir ninguna. */
export function chunkStatements(statements: string[], max: number): string[] {
  const out: string[] = [];
  let cur = '';
  for (const raw of statements) {
    const s = raw.trim().endsWith(';') ? raw.trim() : `${raw.trim()};`;
    if (s.length > max) throw new Error(`Una sentencia supera el tamaño máximo (${s.length} > ${max} caracteres)`);
    if (cur && cur.length + 1 + s.length > max) { out.push(cur); cur = ''; }
    cur = cur ? `${cur}\n${s}` : s;
  }
  if (cur) out.push(cur);
  return out;
}
