// Calcula la huella SHA-256 de un documento publicado (no lo guarda) y busca si existe copia archivada.
// Uso: npm run hash -w @ag/commitments -- --url https://…
import { findArchivedCopy, hashUrl } from '../src/evidence.ts';
import { parseArgs } from './common.ts';

const url = parseArgs(process.argv.slice(2)).get('url');
if (!url) throw new Error('Falta --url');
const h = await hashUrl(url);
console.log(JSON.stringify({ url, ...h, copia_archivada: await findArchivedCopy(url).catch(() => null) }, null, 2));
