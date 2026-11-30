// Lectura sencilla de argumentos "--clave valor" y "--bandera".
import type { Target } from '../src/db.ts';

export function parseArgs(argv: string[]): Map<string, string> {
  const out = new Map<string, string>();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (!a.startsWith('--')) throw new Error(`Argumento no reconocido: ${a}`);
    const next = argv[i + 1];
    if (next && !next.startsWith('--')) {
      out.set(a.slice(2), next);
      i++;
    } else out.set(a.slice(2), 'true');
  }
  return out;
}

export function targetFrom(args: Map<string, string>): Target {
  const t = args.get('target') ?? 'local';
  if (t !== 'local' && t !== 'staging' && t !== 'production') throw new Error(`--target debe ser local, staging o production (recibido: ${t})`);
  if (t === 'production' && args.get('confirm-production') !== 'true') {
    throw new Error('Escribir en producción exige --confirm-production (y autorización del propietario).');
  }
  return t;
}
