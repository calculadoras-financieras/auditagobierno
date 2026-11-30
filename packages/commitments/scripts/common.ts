// Utilidades comunes de los scripts de compromisos.
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WranglerDb, type Target } from '@ag/indicators';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

export function parseArgs(argv: string[]): Map<string, string> {
  const out = new Map<string, string>();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (!a.startsWith('--')) throw new Error(`Argumento no reconocido: ${a}`);
    const next = argv[i + 1];
    if (next && !next.startsWith('--')) { out.set(a.slice(2), next); i++; } else out.set(a.slice(2), 'true');
  }
  return out;
}

export function dbFrom(args: Map<string, string>): WranglerDb {
  const t = args.get('target') ?? 'local';
  if (t !== 'local' && t !== 'staging' && t !== 'production') throw new Error('--target debe ser local, staging o production');
  if (t === 'production' && args.get('confirm-production') !== 'true') throw new Error('Producción exige --confirm-production (y autorización del propietario)');
  return new WranglerDb(t as Target);
}
